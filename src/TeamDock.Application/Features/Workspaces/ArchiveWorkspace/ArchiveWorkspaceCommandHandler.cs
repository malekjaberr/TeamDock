using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.ArchiveWorkspace;

public class ArchiveWorkspaceCommandHandler
    : IRequestHandler<ArchiveWorkspaceCommand, WorkspaceResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly IWorkspaceAccess _access;

    public ArchiveWorkspaceCommandHandler(IApplicationDbContext db, IWorkspaceAccess access)
    {
        _db = db;
        _access = access;
    }

    public async Task<WorkspaceResponse> Handle(
        ArchiveWorkspaceCommand request,
        CancellationToken cancellationToken)
    {
        var membership = await _access.RequireOwnerAsync(request.WorkspaceId, cancellationToken);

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