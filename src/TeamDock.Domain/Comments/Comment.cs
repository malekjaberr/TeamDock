namespace TeamDock.Domain.Comments;

public class Comment
{
    public Guid Id { get; private set; }
    public Guid TaskId { get; private set; }
    public Guid AuthorUserId { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public DateTime CreatedAt { get; private set; }
    public DateTime? UpdatedAt { get; private set; }

    private Comment() { }

    public static Comment Create(Guid taskId, Guid authorUserId, string content)
    {
        return new Comment
        {
            Id = Guid.CreateVersion7(),
            TaskId = taskId,
            AuthorUserId = authorUserId,
            Content = content.Trim(),
            CreatedAt = DateTime.UtcNow
        };
    }
    public void Edit(string content)
    {
        Content = content.Trim();
        UpdatedAt = DateTime.UtcNow;
    }
    public bool CanBeDeletedBy(Guid userId, bool isWorkspaceOwner)
    => AuthorUserId == userId || isWorkspaceOwner;
}