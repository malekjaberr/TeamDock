namespace TeamDock.Domain.Identity;

public enum UserActionPurpose
{
    ResetPassword = 1,
    ConfirmEmail = 2
}

/// Single-use token sent by email. Only its hash is stored.
public class UserActionToken
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public UserActionPurpose Purpose { get; private set; }
    public string TokenHash { get; private set; } = string.Empty;
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? UsedAt { get; private set; }

    private UserActionToken() { }

    public static UserActionToken Create(Guid userId, UserActionPurpose purpose, string tokenHash)
    {
        var now = DateTime.UtcNow;
        return new UserActionToken
        {
            Id = Guid.CreateVersion7(),
            UserId = userId,
            Purpose = purpose,
            TokenHash = tokenHash,
            CreatedAt = now,
            ExpiresAt = now.Add(purpose == UserActionPurpose.ResetPassword
                ? TimeSpan.FromMinutes(30)
                : TimeSpan.FromHours(24))
        };
    }

    public bool IsUsable => UsedAt is null && ExpiresAt > DateTime.UtcNow;

    public void Use() => UsedAt = DateTime.UtcNow;
}
