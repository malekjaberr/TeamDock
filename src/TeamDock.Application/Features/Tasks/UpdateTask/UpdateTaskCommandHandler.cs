using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Notifications;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.UpdateTask;

public class UpdateTaskCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService, INotifier notifier)
    : IRequestHandler<UpdateTaskCommand, TaskResponse>
{
    public async Task<TaskResponse> Handle(UpdateTaskCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var (task, project) = await db.GetWritableTaskAsync(request.TaskId, cancellationToken);
        var newStatus = request.Status ?? task.Status;
        var statusChanged = task.Status != newStatus;

        if (statusChanged && newStatus == TaskItemStatus.Done)
        {
            var planIsOpen = await db.PlanSteps.AnyAsync(s => s.TaskId == task.Id && !s.IsDone, cancellationToken);
            if (planIsOpen)
                throw new ConflictException("Complete every step of the roadmap before marking the task as done.");
        }

        task.Update(
            request.Title ?? task.Title,
            request.Description ?? task.Description,
            newStatus,
            request.Priority ?? task.Priority,
            request.ClearDueDate ? null : request.DueDate ?? task.DueDate);

        if (statusChanged)
        {
            var actor = await identityService.GetProfileAsync(me, cancellationToken);
            var status = newStatus == TaskItemStatus.InProgress ? "In progress" : newStatus.ToString();
            await notifier.NotifyAsync(
                [task.AssigneeUserId, task.CreatedByUserId],
                new NotificationEvent(
                    NotificationType.TaskStatusChanged, me,
                    $"{actor?.DisplayName} moved \"{task.Title}\" to {status}.",
                    project.WorkspaceId, project.Id, task.Id),
                cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
        return await db.GetTaskResponseAsync(task.Id, cancellationToken);
    }
}
