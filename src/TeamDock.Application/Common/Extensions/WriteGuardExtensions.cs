using TeamDock.Domain.Projects;
using TeamDock.Domain.Tasks;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Common.Extensions;

/// Loads what a command is about to change and rejects archived (frozen) targets.
public static class WriteGuardExtensions
{
    public static async Task<Workspace> GetWritableWorkspaceAsync(
        this IApplicationDbContext db, Guid workspaceId, CancellationToken cancellationToken)
    {
        var workspace = await db.Workspaces.FirstOrDefaultAsync(w => w.Id == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        if (workspace.IsArchived)
            throw new ConflictException("Archived workspaces cannot be modified.");
        return workspace;
    }

    public static async Task<Project> GetWritableProjectAsync(
        this IApplicationDbContext db, Guid projectId, CancellationToken cancellationToken)
    {
        var project = await db.Projects.FirstOrDefaultAsync(p => p.Id == projectId, cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        var workspaceIsArchived = await db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == project.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        project.EnsureTasksCanBeModified(workspaceIsArchived);
        return project;
    }

    public static async Task<(TaskItem Task, Project Project)> GetWritableTaskAsync(
        this IApplicationDbContext db, Guid taskId, CancellationToken cancellationToken)
    {
        var task = await db.Tasks.FirstOrDefaultAsync(t => t.Id == taskId, cancellationToken)
            ?? throw new NotFoundException("Task not found.");

        return (task, await db.GetWritableProjectAsync(task.ProjectId, cancellationToken));
    }

    public static async Task EnsureAssigneeIsMemberAsync(
        this IApplicationDbContext db, Guid workspaceId, Guid? assigneeUserId, CancellationToken cancellationToken)
    {
        if (assigneeUserId is null)
            return;

        var isMember = await db.WorkspaceMemberships.AnyAsync(
            m => m.WorkspaceId == workspaceId && m.UserId == assigneeUserId.Value, cancellationToken);

        if (!isMember)
            throw new BadRequestException("Assignee must be a member of the workspace.");
    }

    /// Tasks stay in the workspace when a member goes, without an assignee.
    public static async Task UnassignMemberTasksAsync(
        this IApplicationDbContext db, Guid workspaceId, Guid userId, CancellationToken cancellationToken)
    {
        var tasks = await db.Tasks
            .Where(t => t.AssigneeUserId == userId
                        && db.Projects.Any(p => p.Id == t.ProjectId && p.WorkspaceId == workspaceId))
            .ToListAsync(cancellationToken);

        foreach (var task in tasks)
            task.AssignTo(null);
    }
}
