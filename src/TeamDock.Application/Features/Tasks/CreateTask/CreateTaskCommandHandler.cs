using TeamDock.Domain.Notifications;

namespace TeamDock.Application.Features.Tasks.CreateTask;

public class CreateTaskCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService, INotifier notifier)
    : IRequestHandler<CreateTaskCommand, TaskResponse>
{
    public async Task<TaskResponse> Handle(CreateTaskCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var project = await db.Projects.FirstOrDefaultAsync(p => p.Id == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        var workspaceIsArchived = await db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == project.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        await db.EnsureAssigneeIsMemberAsync(project.WorkspaceId, request.AssigneeUserId, cancellationToken);

        var task = project.CreateTask(
            request.Title, request.Description, request.Priority,
            request.AssigneeUserId, request.DueDate, workspaceIsArchived, me);
        db.Tasks.Add(task);

        if (task.AssigneeUserId.HasValue)
        {
            var actor = await identityService.GetProfileAsync(me, cancellationToken);
            await notifier.NotifyAsync(
                [task.AssigneeUserId],
                new NotificationEvent(
                    NotificationType.TaskAssigned, me,
                    $"{actor?.DisplayName} assigned you \"{task.Title}\".",
                    project.WorkspaceId, project.Id, task.Id),
                cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
        return await db.GetTaskResponseAsync(task.Id, cancellationToken);
    }
}
