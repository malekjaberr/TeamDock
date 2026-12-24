namespace TeamDock.Domain.Files;

/// Metadata only; the bytes live behind IFileStorage.
public class ProjectFile
{
    public Guid Id { get; private set; }
    public Guid ProjectId { get; private set; }
    public Guid? FolderId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string ContentType { get; private set; } = string.Empty;
    public long Size { get; private set; }
    public Guid? UploadedByUserId { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private ProjectFile() { }

    public static ProjectFile Create(
        Guid projectId, Guid? folderId, string name, string contentType, long size, Guid uploadedByUserId) => new()
    {
        Id = Guid.CreateVersion7(),
        ProjectId = projectId,
        FolderId = folderId,
        Name = name,
        ContentType = contentType,
        Size = size,
        UploadedByUserId = uploadedByUserId,
        CreatedAt = DateTime.UtcNow
    };

    public void Update(string name, Guid? folderId)
    {
        Name = name;
        FolderId = folderId;
    }

    public bool CanBeDeletedBy(Guid userId, bool isWorkspaceOwner) => UploadedByUserId == userId || isWorkspaceOwner;
}
