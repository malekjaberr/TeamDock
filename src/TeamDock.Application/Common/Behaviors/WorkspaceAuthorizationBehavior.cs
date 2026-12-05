using MediatR;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Security;

namespace TeamDock.Application.Common.Behaviors;

public class WorkspaceAuthorizationBehavior<TRequest, TResponse>
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private readonly IWorkspaceAccess _access;
    private readonly IWorkspaceContext _context;

    public WorkspaceAuthorizationBehavior(IWorkspaceAccess access, IWorkspaceContext context)
    {
        _access = access;
        _context = context;
    }

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        if (request is IRequireWorkspaceOwner ownerRequest)
        {
            var membership = await _access.RequireOwnerAsync(ownerRequest.WorkspaceId, cancellationToken);
            _context.Set(membership);
        }
        else if (request is IRequireWorkspaceMember memberRequest)
        {
            var membership = await _access.RequireMemberAsync(memberRequest.WorkspaceId, cancellationToken);
            _context.Set(membership);
        }

        if (request is IRequireProjectOwner projectOwner)
        {
            var membership = await _access.RequireProjectOwnerAsync(projectOwner.ProjectId, cancellationToken);
            _context.Set(membership);
        }
        else if (request is IRequireProjectMember projectMember)
        {
            var membership = await _access.RequireProjectMemberAsync(projectMember.ProjectId, cancellationToken);
            _context.Set(membership);
        }

        if (request is IRequireTaskMember taskMember)
        {
            var membership = await _access.RequireTaskMemberAsync(taskMember.TaskId, cancellationToken);
            _context.Set(membership);
        }

        if (request is IRequireCommentMember commentMember)
        {
            var membership = await _access.RequireCommentMemberAsync(commentMember.CommentId, cancellationToken);
            _context.Set(membership);
        }

        return await next();
    }
}