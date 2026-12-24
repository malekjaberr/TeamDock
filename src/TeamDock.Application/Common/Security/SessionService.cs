using TeamDock.Domain.Identity;

namespace TeamDock.Application.Common.Security;

public class SessionService(
    IApplicationDbContext db,
    IIdentityService identityService,
    IJwtTokenGenerator tokenGenerator) : ISessionService
{
    public static readonly TimeSpan RefreshLifetime = TimeSpan.FromDays(14);

    /// A client that lost the response, or two tabs refreshing together, may present a token
    /// that was replaced a moment ago. After this window the same thing is treated as theft.
    private static readonly TimeSpan ReuseGrace = TimeSpan.FromSeconds(10);

    public SessionTokens Start(SessionUser user) => Issue(user, Guid.CreateVersion7());

    public async Task<(SessionTokens Tokens, SessionUser User)> RefreshAsync(
        string refreshToken, CancellationToken cancellationToken)
    {
        var userId = await FindUserIdAsync(refreshToken, cancellationToken) ?? throw Rejected();

        // One at a time per user: a renewal that overlaps a sign-out or a password change
        // would otherwise bring the ended session back.
        var renewed = await db.WithLockAsync(
            userId, () => TryRenewAsync(refreshToken, cancellationToken), cancellationToken);
        return renewed ?? throw Rejected();
    }

    /// Null when rejected. Throwing would roll back the end of a stolen session.
    private async Task<(SessionTokens Tokens, SessionUser User)?> TryRenewAsync(
        string refreshToken, CancellationToken cancellationToken)
    {
        var token = await FindAsync(refreshToken, cancellationToken);
        if (token is null)
            return null;

        if (token.IsActive)
        {
            token.Rotate();
        }
        else if (token.WasRotated)
        {
            var sessionIsAlive = await db.RefreshTokens.AnyAsync(
                t => t.SessionId == token.SessionId && t.RevokedAt == null, cancellationToken);

            if (!sessionIsAlive)
                return null;

            if (token.RevokedAt < DateTime.UtcNow - ReuseGrace)
            {
                await EndSessionAsync(token.SessionId, cancellationToken);
                await db.SaveChangesAsync(cancellationToken);
                return null;
            }
        }
        else
        {
            return null;
        }

        var user = await identityService.GetSessionUserAsync(token.UserId, cancellationToken);
        if (user is null)
            return null;

        var tokens = Issue(user, token.SessionId);
        await db.SaveChangesAsync(cancellationToken);

        var now = DateTime.UtcNow;
        await db.RefreshTokens
            .Where(t => t.UserId == user.UserId && t.ExpiresAt < now)
            .ExecuteDeleteAsync(cancellationToken);
        return (tokens, user);
    }

    public Task<bool> IsAliveAsync(Guid userId, Guid sessionId, CancellationToken cancellationToken) =>
        db.RefreshTokens.AnyAsync(
            t => t.SessionId == sessionId && t.UserId == userId && t.RevokedAt == null, cancellationToken);

    public async Task EndAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var userId = await FindUserIdAsync(refreshToken, cancellationToken);
        if (userId is null)
            return;

        await db.WithLockAsync(userId.Value, async () =>
        {
            var token = await FindAsync(refreshToken, cancellationToken);
            await EndSessionAsync(token!.SessionId, cancellationToken);
            return await db.SaveChangesAsync(cancellationToken);
        }, cancellationToken);
    }

    public async Task EndAllAsync(Guid userId, CancellationToken cancellationToken)
    {
        var tokens = await db.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null)
            .ToListAsync(cancellationToken);

        foreach (var token in tokens)
            token.Revoke();
    }

    private SessionTokens Issue(SessionUser user, Guid sessionId)
    {
        var (raw, hash) = SecureToken.Create();
        db.RefreshTokens.Add(RefreshToken.Create(user.UserId, sessionId, hash, RefreshLifetime));

        var access = tokenGenerator.Generate(
            user.UserId, user.Email, user.DisplayName, user.SecurityStamp, sessionId);
        return new SessionTokens(access.Token, access.ExpiresAtUtc, raw);
    }

    /// Reads no entity, so the row is loaded fresh once the lock is held.
    private Task<Guid?> FindUserIdAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var hash = SecureToken.Hash(refreshToken);
        return db.RefreshTokens
            .Where(t => t.TokenHash == hash)
            .Select(t => (Guid?)t.UserId)
            .FirstOrDefaultAsync(cancellationToken);
    }

    private Task<RefreshToken?> FindAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var hash = SecureToken.Hash(refreshToken);
        return db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, cancellationToken);
    }

    private async Task EndSessionAsync(Guid sessionId, CancellationToken cancellationToken)
    {
        var tokens = await db.RefreshTokens
            .Where(t => t.SessionId == sessionId && t.RevokedAt == null)
            .ToListAsync(cancellationToken);

        foreach (var token in tokens)
            token.Revoke();
    }

    private static UnauthorizedException Rejected() => new("Your session has ended. Sign in again.");
}
