using MediatR;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Workspaces.CreateWorkspace;

public class CreateWorkspaceCommandHandler
    : IRequestHandler<CreateWorkspaceCommand, WorkspaceResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public CreateWorkspaceCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<WorkspaceResponse> Handle(
        CreateWorkspaceCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var (workspace, membership) = Workspace.Create(
            request.Name, request.Description, userId);

        _db.Workspaces.Add(workspace);
        _db.WorkspaceMemberships.Add(membership);

        await _db.SaveChangesAsync(cancellationToken);

        return new WorkspaceResponse(
            workspace.Id,
            workspace.Name,
            workspace.Description,
            workspace.CreatedAt,
            workspace.IsArchived,
            membership.Role.ToString());
    }
}