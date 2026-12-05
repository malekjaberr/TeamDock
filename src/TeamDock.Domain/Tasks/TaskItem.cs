namespace TeamDock.Domain.Tasks;

public class TaskItem
{
    public Guid Id { get; private set; }
    public Guid ProjectId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public TaskItemStatus Status { get; private set; }
    public TaskItemPriority Priority { get; private set; }
    public Guid? AssigneeUserId { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime? DueDate { get; private set; }

    private TaskItem() { }

    public static TaskItem Create(
        Guid projectId,
        string title,
        string? description,
        TaskItemPriority priority,
        Guid? assigneeUserId,
        DateTime? dueDate)
    {
        return new TaskItem
        {
            Id = Guid.CreateVersion7(),
            ProjectId = projectId,
            Title = title.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            Status = TaskItemStatus.Todo,
            Priority = priority,
            AssigneeUserId = assigneeUserId,
            CreatedAt = DateTime.UtcNow,
            DueDate = dueDate
        };
    }
    public void Update(
    string title,
    string? description,
    TaskItemStatus status,
    TaskItemPriority priority,
    DateTime? dueDate)
    {
        Title = title.Trim();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Status = status;
        Priority = priority;
        DueDate = dueDate;
    }

    public void AssignTo(Guid? assigneeUserId)
    {
        AssigneeUserId = assigneeUserId;
    }
}