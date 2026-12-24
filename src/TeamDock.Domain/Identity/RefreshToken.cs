namespace TeamDock.Domain.Identity;

/// Tokens created by rotating one another share a SessionId (one sign-in on one device).
/// Only a hash is stored, so a database leak does not expose usable tokens.
public class RefreshToken
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public Guid SessionId { get; private set; }
    public string TokenHash { get; private set; } = string.Empty;
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }

    /// True when it was replaced by a newer token, false when the session was ended.
    public bool WasRotated { get; private set; }

    private RefreshToken() { }

    public static RefreshToken Create(Guid userId, Guid sessionId, string tokenHash, TimeSpan lifetime)
    {
        var now = DateTime.UtcNow;
        return new RefreshToken
        {
            Id = Guid.CreateVersion7(),
            UserId = userId,
            SessionId = sessionId,
            TokenHash = tokenHash,
            CreatedAt = now,
            ExpiresAt = now.Add(lifetime)
        };
    }

    public bool IsActive => RevokedAt is null && ExpiresAt > DateTime.UtcNow;

    public void Rotate()
    {
        RevokedAt = DateTime.UtcNow;
        WasRotated = true;
    }

    public void Revoke() => RevokedAt ??= DateTime.UtcNow;
}
