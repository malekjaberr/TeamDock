namespace TeamDock.Domain.Workspaces;

public class Workspace
{
    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public bool IsArchived { get; private set; }


    private Workspace() { }

    public static Workspace Create(string name, string? description)
    {
        return new Workspace
        {
            Id = Guid.CreateVersion7(),
            Name = name.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            CreatedAt = DateTime.UtcNow,
            IsArchived = false
        };
    }
}