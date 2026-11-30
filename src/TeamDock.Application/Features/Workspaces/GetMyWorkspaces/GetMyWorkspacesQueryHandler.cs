using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.GetMyWorkspaces;

public class GetMyWorkspacesQueryHandler
    : IRequestHandler<GetMyWorkspacesQuery, IReadOnlyList<WorkspaceResponse>>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public GetMyWorkspacesQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<WorkspaceResponse>> Handle(
        GetMyWorkspacesQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var workspaces = await _db.WorkspaceMemberships
            .AsNoTracking()
            .Where(m => m.UserId == userId)
            .Join(
                _db.Workspaces,
                m => m.WorkspaceId,
                w => w.Id,
                (m, w) => new { w, m.Role })
            .OrderByDescending(x => x.w.CreatedAt)
            .Select(x => new WorkspaceResponse(
                x.w.Id,
                x.w.Name,
                x.w.Description,
                x.w.CreatedAt,
                x.w.IsArchived,
                x.Role.ToString()))
            .ToListAsync(cancellationToken);

        return workspaces;
    }
}