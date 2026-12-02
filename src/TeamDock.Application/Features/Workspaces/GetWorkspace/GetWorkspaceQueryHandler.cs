using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.GetWorkspace;

public class GetWorkspaceQueryHandler : IRequestHandler<GetWorkspaceQuery, WorkspaceResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly IWorkspaceContext _context;

    public GetWorkspaceQueryHandler(IApplicationDbContext db, IWorkspaceContext context)
    {
        _db = db;
        _context = context;
    }

    public async Task<WorkspaceResponse> Handle(
        GetWorkspaceQuery request,
        CancellationToken cancellationToken)
    {
        var membership = _context.Membership;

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