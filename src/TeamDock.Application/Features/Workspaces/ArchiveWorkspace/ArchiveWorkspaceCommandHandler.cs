using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Workspaces.ArchiveWorkspace;

public class ArchiveWorkspaceCommandHandler
    : IRequestHandler<ArchiveWorkspaceCommand, WorkspaceResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public ArchiveWorkspaceCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<WorkspaceResponse> Handle(
        ArchiveWorkspaceCommand request,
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
            throw new ForbiddenException("Only the workspace owner can archive it.");

        var workspace = await _db.Workspaces
            .FirstOrDefaultAsync(w => w.Id == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        workspace.Archive();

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