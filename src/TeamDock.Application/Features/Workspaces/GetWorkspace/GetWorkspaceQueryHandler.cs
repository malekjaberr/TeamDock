using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.GetWorkspace;

public class GetWorkspaceQueryHandler : IRequestHandler<GetWorkspaceQuery, WorkspaceResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public GetWorkspaceQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<WorkspaceResponse> Handle(
        GetWorkspaceQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _db.WorkspaceMemberships
            .AsNoTracking()
            .Where(m => m.WorkspaceId == request.WorkspaceId && m.UserId == userId)
            .Join(
                _db.Workspaces,
                m => m.WorkspaceId,
                w => w.Id,
                (m, w) => new WorkspaceResponse(
                    w.Id,
                    w.Name,
                    w.Description,
                    w.CreatedAt,
                    w.IsArchived,
                    m.Role.ToString()))
            .FirstOrDefaultAsync(cancellationToken);

        return result ?? throw new NotFoundException("Workspace not found.");
    }
}