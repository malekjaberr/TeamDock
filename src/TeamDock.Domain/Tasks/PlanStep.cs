namespace TeamDock.Domain.Tasks;

/// One node of a task's plan tree. Order rules live in <see cref="TaskPlan"/>.
public class PlanStep
{
    public Guid Id { get; private set; }
    public Guid TaskId { get; private set; }
    public Guid? ParentStepId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public int Position { get; private set; }
    public bool IsDone { get; private set; }
    public DateTime? CompletedAt { get; private set; }
    public Guid? CompletedByUserId { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private PlanStep() { }

    internal static PlanStep Create(Guid taskId, Guid? parentStepId, string title, int position) => new()
    {
        Id = Guid.CreateVersion7(),
        TaskId = taskId,
        ParentStepId = parentStepId,
        Title = title.Trim(),
        Position = position,
        CreatedAt = DateTime.UtcNow
    };

    internal void Rename(string title) => Title = title.Trim();

    internal void MoveTo(int position) => Position = position;

    internal void Complete(Guid userId)
    {
        IsDone = true;
        CompletedAt = DateTime.UtcNow;
        CompletedByUserId = userId;
    }

    internal void Reopen()
    {
        IsDone = false;
        CompletedAt = null;
        CompletedByUserId = null;
    }
}
