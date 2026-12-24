using TeamDock.Domain.Common;
using TeamDock.Domain.Tasks;

namespace TeamDock.Domain.Projects;

public class Project
{
    public Guid Id { get; private set; }
    public Guid WorkspaceId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public ProjectStatus Status { get; private set; }
    public DateTime? Deadline { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public bool IsArchived { get; private set; }

    private Project() { }

    public static Project Create(
        Guid workspaceId,
        string name,
        string? description,
        ProjectStatus status,
        DateTime? deadline)
    {
        return new Project
        {
            Id = Guid.CreateVersion7(),
            WorkspaceId = workspaceId,
            Name = name.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            Status = status,
            Deadline = deadline,
            CreatedAt = DateTime.UtcNow,
            IsArchived = false
        };
    }

    public void Update(string name, string? description, ProjectStatus status, DateTime? deadline)
    {
        if (IsArchived)
            throw new DomainException("Archived projects cannot be modified.");

        Name = name.Trim();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Status = status;
        Deadline = deadline;
    }

    public void Archive()
    {
        if (IsArchived)
            throw new DomainException("Project is already archived.");

        IsArchived = true;
    }

    public void Unarchive(bool workspaceIsArchived)
    {
        if (workspaceIsArchived)
            throw new DomainException("Restore the workspace before restoring its projects.");
        if (!IsArchived)
            throw new DomainException("Project is not archived.");

        IsArchived = false;
    }

    public TaskItem CreateTask(
    string title,
    string? description,
    TaskItemPriority priority,
    Guid? assigneeUserId,
    DateTime? dueDate,
    bool workspaceIsArchived,
    Guid createdByUserId)
    {
        if (workspaceIsArchived)
            throw new DomainException("Archived workspaces cannot receive new tasks.");

        if (IsArchived)
            throw new DomainException("Archived projects cannot receive new tasks.");

        return TaskItem.Create(Id, title, description, priority, assigneeUserId, dueDate, createdByUserId);
    }
    public void EnsureTasksCanBeModified(bool workspaceIsArchived)
    {
        if (workspaceIsArchived)
            throw new DomainException("Archived workspaces cannot be modified.");

        if (IsArchived)
            throw new DomainException("Archived projects cannot be modified.");
    }
}