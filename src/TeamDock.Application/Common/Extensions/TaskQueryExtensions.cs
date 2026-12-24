using TeamDock.Application.Features.Labels;
using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Common.Extensions;

public static class TaskQueryExtensions
{
    public static IQueryable<TaskResponse> SelectTaskResponses(
        this IQueryable<TaskItem> tasks, IApplicationDbContext db) =>
        tasks.Select(t => new TaskResponse(
            t.Id,
            t.ProjectId,
            t.Title,
            t.Description,
            t.Status.ToString(),
            t.Priority.ToString(),
            t.AssigneeUserId,
            t.CreatedAt,
            t.DueDate,
            db.TaskLabels
                .Where(x => x.TaskId == t.Id)
                .Join(db.Labels, x => x.LabelId, l => l.Id, (x, l) => l)
                .OrderBy(l => l.Name)
                .Select(l => new LabelResponse(l.Id, l.Name, l.Color.ToString()))
                .ToList(),
            db.PlanSteps.Count(s => s.TaskId == t.Id && s.IsDone),
            db.PlanSteps.Count(s => s.TaskId == t.Id),
            db.ChecklistItems.Count(c => c.TaskId == t.Id && c.IsDone),
            db.ChecklistItems.Count(c => c.TaskId == t.Id),
            db.Comments.Count(c => c.TaskId == t.Id)));

    public static async Task<TaskResponse> GetTaskResponseAsync(
        this IApplicationDbContext db, Guid taskId, CancellationToken cancellationToken) =>
        await db.Tasks
            .AsNoTracking()
            .Where(t => t.Id == taskId)
            .SelectTaskResponses(db)
            .FirstOrDefaultAsync(cancellationToken)
        ?? throw new NotFoundException("Task not found.");
}
