using MediatR;
using TeamDock.Application.Common.Security;

namespace TeamDock.Application.Features.Comments.DeleteComment;

public record DeleteCommentCommand(Guid CommentId)
    : IRequest, IRequireCommentMember;