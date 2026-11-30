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
}