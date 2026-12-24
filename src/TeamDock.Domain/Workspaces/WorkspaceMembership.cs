using TeamDock.Domain.Common;

namespace TeamDock.Domain.Workspaces;

public class WorkspaceMembership
{
    public Guid WorkspaceId { get; private set; }
    public Guid UserId { get; private set; }
    public WorkspaceRole Role { get; private set; }
    public DateTime JoinedAt { get; private set; }

    private WorkspaceMembership() { }

    public static WorkspaceMembership Create(Guid workspaceId, Guid userId, WorkspaceRole role)
    {
        return new WorkspaceMembership
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            Role = role,
            JoinedAt = DateTime.UtcNow
        };
    }

    internal void ChangeRole(WorkspaceRole role) => Role = role;

    public void EnsureCanLeave()
    {
        if (Role == WorkspaceRole.Owner)
            throw new DomainException("Transfer the ownership to another member before leaving.");
    }
}