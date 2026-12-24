namespace TeamDock.Api.Controllers.Comments;

public record UpdateCommentRequest(string Content, IReadOnlyList<Guid>? MentionedUserIds = null);