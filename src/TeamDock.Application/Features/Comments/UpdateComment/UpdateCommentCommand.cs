using TeamDock.Application.Features.Comments.CreateComment;

namespace TeamDock.Application.Features.Comments.UpdateComment;

public record UpdateCommentCommand(Guid CommentId, string Content, IReadOnlyList<Guid>? MentionedUserIds = null)
    : IRequest<CommentResponse>, IRequireCommentMember;
