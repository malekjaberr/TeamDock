using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.GetWorkspace;

public class GetWorkspaceQueryHandler : IRequestHandler<GetWorkspaceQuery, WorkspaceResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly IWorkspaceAccess _access;

    public GetWorkspaceQueryHandler(IApplicationDbContext db, IWorkspaceAccess access)
    {
        _db = db;
        _access = access;
    }

    public async Task<WorkspaceResponse> Handle(
        GetWorkspaceQuery request,
        CancellationToken cancellationToken)
    {
        var membership = await _access.RequireMemberAsync(request.WorkspaceId, cancellationToken);

        var workspace = await _db.Workspaces
            .AsNoTracking()
            .FirstOrDefaultAsync(w => w.Id == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        return new WorkspaceResponse(
            workspace.Id,
            workspace.Name,
            workspace.Description,
            workspace.CreatedAt,
            workspace.IsArchived,
            membership.Role.ToString());
    }
}