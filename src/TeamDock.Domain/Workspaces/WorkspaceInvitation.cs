using TeamDock.Domain.Common;

namespace TeamDock.Domain.Workspaces;

public enum InvitationStatus
{
    Pending = 1,
    Accepted = 2,
    Declined = 3,
    Revoked = 4
}

public class WorkspaceInvitation
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(7);

    public Guid Id { get; private set; }
    public Guid WorkspaceId { get; private set; }

    /// Normalized (trimmed, lower case).
    public string Email { get; private set; } = string.Empty;

    /// Set when the invited person already had an account at the time of the invitation.
    public Guid? InvitedUserId { get; private set; }

    public Guid InvitedByUserId { get; private set; }
    public string TokenHash { get; private set; } = string.Empty;
    public InvitationStatus Status { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? RespondedAt { get; private set; }

    private WorkspaceInvitation() { }

    public static WorkspaceInvitation Create(
        Guid workspaceId, string email, Guid? invitedUserId, Guid invitedByUserId, string tokenHash)
    {
        var now = DateTime.UtcNow;
        return new WorkspaceInvitation
        {
            Id = Guid.CreateVersion7(),
            WorkspaceId = workspaceId,
            Email = NormalizeEmail(email),
            InvitedUserId = invitedUserId,
            InvitedByUserId = invitedByUserId,
            TokenHash = tokenHash,
            Status = InvitationStatus.Pending,
            CreatedAt = now,
            ExpiresAt = now.Add(Lifetime)
        };
    }

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    public bool IsOpen => Status == InvitationStatus.Pending && ExpiresAt > DateTime.UtcNow;

    public void Accept() => Close(InvitationStatus.Accepted);

    public void Decline() => Close(InvitationStatus.Declined);

    public void Revoke()
    {
        // An expired invitation can still be cleared from the list.
        if (Status != InvitationStatus.Pending)
            throw new DomainException("This invitation has already been answered.");
        Status = InvitationStatus.Revoked;
        RespondedAt = DateTime.UtcNow;
    }

    private void Close(InvitationStatus status)
    {
        if (Status != InvitationStatus.Pending)
            throw new DomainException("This invitation is no longer open.");
        if (ExpiresAt <= DateTime.UtcNow)
            throw new DomainException("This invitation has expired. Ask for a new one.");
        Status = status;
        RespondedAt = DateTime.UtcNow;
    }
}
