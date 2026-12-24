namespace TeamDock.Domain.Comments;

public class CommentMention
{
    public Guid CommentId { get; private set; }
    public Guid UserId { get; private set; }

    private CommentMention() { }

    public static CommentMention Create(Guid commentId, Guid userId) => new() { CommentId = commentId, UserId = userId };
}
