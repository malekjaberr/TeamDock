using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Comments.CreateComment;

namespace TeamDock.Application.Features.Comments.UpdateComment;

public record UpdateCommentCommand(Guid CommentId, string Content)
    : IRequest<CommentResponse>, IRequireCommentMember;