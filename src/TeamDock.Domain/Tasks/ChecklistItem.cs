namespace TeamDock.Domain.Tasks;

/// A free-order reminder inside a task. Unlike plan steps, items enforce nothing.
public class ChecklistItem
{
    public const int MaxPerTask = 50;

    public Guid Id { get; private set; }
    public Guid TaskId { get; private set; }
    public string Text { get; private set; } = string.Empty;
    public bool IsDone { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private ChecklistItem() { }

    public static ChecklistItem Create(Guid taskId, string text) => new()
    {
        Id = Guid.CreateVersion7(),
        TaskId = taskId,
        Text = text.Trim(),
        CreatedAt = DateTime.UtcNow
    };

    public void Update(string text, bool isDone)
    {
        Text = text.Trim();
        IsDone = isDone;
    }
}
