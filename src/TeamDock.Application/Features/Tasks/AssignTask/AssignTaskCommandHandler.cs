using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Notifications;

namespace TeamDock.Application.Features.Tasks.AssignTask;

public class AssignTaskCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService, INotifier notifier)
    : IRequestHandler<AssignTaskCommand, TaskResponse>
{
    public async Task<TaskResponse> Handle(AssignTaskCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var (task, project) = await db.GetWritableTaskAsync(request.TaskId, cancellationToken);
        await db.EnsureAssigneeIsMemberAsync(project.WorkspaceId, request.AssigneeUserId, cancellationToken);

        if (task.AssigneeUserId != request.AssigneeUserId)
        {
            task.AssignTo(request.AssigneeUserId);

            var actor = await identityService.GetProfileAsync(me, cancellationToken);
            await notifier.NotifyAsync(
                [task.AssigneeUserId],
                new NotificationEvent(
                    NotificationType.TaskAssigned, me,
                    $"{actor?.DisplayName} assigned you \"{task.Title}\".",
                    project.WorkspaceId, project.Id, task.Id),
                cancellationToken);

            await db.SaveChangesAsync(cancellationToken);
        }

        return await db.GetTaskResponseAsync(task.Id, cancellationToken);
    }
}
