namespace TeamDock.Application.Common.Abstractions;

public record SessionTokens(string AccessToken, DateTime ExpiresAtUtc, string RefreshToken);

public record SessionUser(Guid UserId, string Email, string DisplayName, string SecurityStamp);

public interface ISessionService
{
    /// Adds a new session to the unit of work. The caller saves.
    SessionTokens Start(SessionUser user);

    Task<(SessionTokens Tokens, SessionUser User)> RefreshAsync(string refreshToken, CancellationToken cancellationToken);

    /// False once the session was signed out or revoked, even if its access token has not expired.
    Task<bool> IsAliveAsync(Guid userId, Guid sessionId, CancellationToken cancellationToken);

    Task EndAsync(string refreshToken, CancellationToken cancellationToken);

    /// Marks every session of the user as ended. The caller saves, inside WithLockAsync(userId).
    Task EndAllAsync(Guid userId, CancellationToken cancellationToken);
}
