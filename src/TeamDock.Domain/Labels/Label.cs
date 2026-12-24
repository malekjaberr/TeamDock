namespace TeamDock.Domain.Labels;

public enum LabelColor
{
    Red = 1,
    Amber = 2,
    Green = 3,
    Teal = 4,
    Blue = 5,
    Purple = 6,
    Pink = 7,
    Gray = 8
}

public class Label
{
    public const int MaxPerWorkspace = 50;

    public Guid Id { get; private set; }
    public Guid WorkspaceId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public LabelColor Color { get; private set; }

    private Label() { }

    public static Label Create(Guid workspaceId, string name, LabelColor color) => new()
    {
        Id = Guid.CreateVersion7(),
        WorkspaceId = workspaceId,
        Name = name.Trim(),
        Color = color
    };

    public void Update(string name, LabelColor color)
    {
        Name = name.Trim();
        Color = color;
    }
}

public class TaskLabel
{
    public Guid TaskId { get; private set; }
    public Guid LabelId { get; private set; }

    private TaskLabel() { }

    public static TaskLabel Create(Guid taskId, Guid labelId) => new() { TaskId = taskId, LabelId = labelId };
}
