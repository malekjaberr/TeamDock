using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Workspaces.UpdateWorkspace;

public class UpdateWorkspaceCommandHandler
    : IRequestHandler<UpdateWorkspaceCommand, WorkspaceResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public UpdateWorkspaceCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<WorkspaceResponse> Handle(
        UpdateWorkspaceCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var membership = await _db.WorkspaceMemberships
            .AsNoTracking()
            .FirstOrDefaultAsync(
                m => m.WorkspaceId == request.WorkspaceId && m.UserId == userId,
                cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        if (membership.Role != WorkspaceRole.Owner)
            throw new ForbiddenException("Only the workspace owner can update it.");

        var workspace = await _db.Workspaces
            .FirstOrDefaultAsync(w => w.Id == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        workspace.Update(request.Name, request.Description);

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