using TeamDock.Domain.Common;
using TeamDock.Domain.Projects;

namespace TeamDock.Domain.Workspaces;

public class Workspace
{
    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public bool IsArchived { get; private set; }


    private Workspace() { }

    public static (Workspace Workspace, WorkspaceMembership OwnerMembership) Create(
    string name, string? description, Guid ownerId)
    {
        var workspace = new Workspace
        {
            Id = Guid.CreateVersion7(),
            Name = name.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            CreatedAt = DateTime.UtcNow,
            IsArchived = false
        };

        var membership = WorkspaceMembership.Create(workspace.Id, ownerId, WorkspaceRole.Owner);

        return (workspace, membership);
    }
    public void Update(string name, string? description)
    {
        if (IsArchived)
            throw new DomainException("Archived workspaces cannot be modified.");

        Name = name.Trim();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
    }
    public void Archive()
    {
        if (IsArchived)
            throw new DomainException("Workspace is already archived.");

        IsArchived = true;
    }
    public void Unarchive()
    {
        if (!IsArchived)
            throw new DomainException("Workspace is not archived.");

        IsArchived = false;
    }

    /// The previous owner stays as a member, so a workspace always has exactly one owner.
    public void TransferOwnership(WorkspaceMembership currentOwner, WorkspaceMembership newOwner)
    {
        if (IsArchived)
            throw new DomainException("Archived workspaces cannot be modified.");
        if (currentOwner.Role != WorkspaceRole.Owner)
            throw new DomainException("Only the owner can transfer the ownership.");
        if (currentOwner.UserId == newOwner.UserId)
            throw new DomainException("This member already owns the workspace.");

        currentOwner.ChangeRole(WorkspaceRole.Member);
        newOwner.ChangeRole(WorkspaceRole.Owner);
    }

    public WorkspaceMembership AddMember(Guid userId)
    {
        if (IsArchived)
            throw new DomainException("Archived workspaces cannot be modified.");

        return WorkspaceMembership.Create(Id, userId, WorkspaceRole.Member);
    }

    public void EnsureMemberCanBeRemoved(WorkspaceMembership membership)
    {
        if (IsArchived)
            throw new DomainException("Archived workspaces cannot be modified.");

        if (membership.Role == WorkspaceRole.Owner)
            throw new DomainException("The workspace owner cannot be removed.");
    }
    public Project CreateProject(
    string name,
    string? description,
    ProjectStatus status,
    DateTime? deadline)
    {
        if (IsArchived)
            throw new DomainException("Archived workspaces cannot receive new projects.");

        return Project.Create(Id, name, description, status, deadline);
    }
}