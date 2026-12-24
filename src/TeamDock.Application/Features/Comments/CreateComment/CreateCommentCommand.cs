namespace TeamDock.Application.Features.Comments.CreateComment;

public record CreateCommentCommand(Guid TaskId, string Content, IReadOnlyList<Guid>? MentionedUserIds = null)
    : IRequest<CommentResponse>, IRequireTaskMember;

public record CommentResponse(
    Guid Id,
    Guid TaskId,
    Guid AuthorUserId,
    string AuthorDisplayName,
    string Content,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    IReadOnlyList<MentionResponse> Mentions);
