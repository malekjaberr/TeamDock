namespace TeamDock.Api.Controllers.Comments;

public record CreateCommentRequest(string Content, IReadOnlyList<Guid>? MentionedUserIds = null);