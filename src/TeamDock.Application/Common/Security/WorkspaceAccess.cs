using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Common.Security;

public class WorkspaceAccess : IWorkspaceAccess
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public WorkspaceAccess(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<WorkspaceMembership> RequireMemberAsync(
        Guid workspaceId, CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        return await _db.WorkspaceMemberships
            .AsNoTracking()
            .FirstOrDefaultAsync(
                m => m.WorkspaceId == workspaceId && m.UserId == userId,
                cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");
    }

    public async Task<WorkspaceMembership> RequireOwnerAsync(
        Guid workspaceId, CancellationToken cancellationToken)
    {
        var membership = await RequireMemberAsync(workspaceId, cancellationToken);

        if (membership.Role != WorkspaceRole.Owner)
            throw new ForbiddenException("Only the workspace owner can perform this action.");

        return membership;
    }
}