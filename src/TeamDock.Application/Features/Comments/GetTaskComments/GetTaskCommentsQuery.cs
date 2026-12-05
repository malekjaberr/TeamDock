using MediatR;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Comments.CreateComment;

namespace TeamDock.Application.Features.Comments.GetTaskComments;

public record GetTaskCommentsQuery(Guid TaskId, int Page, int PageSize)
    : IRequest<PagedResult<CommentResponse>>, IRequireTaskMember;