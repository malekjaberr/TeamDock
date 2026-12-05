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

    public async Task<WorkspaceMembership> RequireProjectMemberAsync(
    Guid projectId, CancellationToken cancellationToken)
    {
        var workspaceId = await _db.Projects
            .AsNoTracking()
            .Where(p => p.Id == projectId)
            .Select(p => (Guid?)p.WorkspaceId)
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        return await RequireMemberAsync(workspaceId, cancellationToken);
    }

    public async Task<WorkspaceMembership> RequireProjectOwnerAsync(
        Guid projectId, CancellationToken cancellationToken)
    {
        var workspaceId = await _db.Projects
            .AsNoTracking()
            .Where(p => p.Id == projectId)
            .Select(p => (Guid?)p.WorkspaceId)
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        return await RequireOwnerAsync(workspaceId, cancellationToken);
    }

    public async Task<WorkspaceMembership> RequireTaskMemberAsync(
    Guid taskId, CancellationToken cancellationToken)
    {
        var workspaceId = await _db.Tasks
            .AsNoTracking()
            .Where(t => t.Id == taskId)
            .Join(_db.Projects, t => t.ProjectId, p => p.Id, (t, p) => (Guid?)p.WorkspaceId)
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("Task not found.");

        return await RequireMemberAsync(workspaceId, cancellationToken);
    }

    public async Task<WorkspaceMembership> RequireCommentMemberAsync(
    Guid commentId, CancellationToken cancellationToken)
    {
        var workspaceId = await _db.Comments
            .AsNoTracking()
            .Where(c => c.Id == commentId)
            .Join(_db.Tasks, c => c.TaskId, t => t.Id, (c, t) => t.ProjectId)
            .Join(_db.Projects, projectId => projectId, p => p.Id, (projectId, p) => (Guid?)p.WorkspaceId)
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("Comment not found.");

        return await RequireMemberAsync(workspaceId, cancellationToken);
    }
}