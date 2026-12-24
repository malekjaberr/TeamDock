namespace TeamDock.Domain.Files;

public class Folder
{
    public const int MaxDepth = 10;

    public Guid Id { get; private set; }
    public Guid ProjectId { get; private set; }
    public Guid? ParentFolderId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public Guid? CreatedByUserId { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private Folder() { }

    public static Folder Create(Guid projectId, Guid? parentFolderId, string name, Guid createdByUserId) => new()
    {
        Id = Guid.CreateVersion7(),
        ProjectId = projectId,
        ParentFolderId = parentFolderId,
        Name = name.Trim(),
        CreatedByUserId = createdByUserId,
        CreatedAt = DateTime.UtcNow
    };

    public void Update(string name, Guid? parentFolderId)
    {
        Name = name.Trim();
        ParentFolderId = parentFolderId;
    }
}
