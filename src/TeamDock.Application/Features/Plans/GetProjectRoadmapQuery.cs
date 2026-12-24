using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Plans;

/// Every task of the project that has a plan, unfinished tasks and nearest due dates first.
public record GetProjectRoadmapQuery(Guid ProjectId) : IRequest<IReadOnlyList<RoadmapTaskResponse>>, IRequireProjectMember;

public record RoadmapTaskResponse(
    Guid Id, string Title, string Status, Guid? AssigneeUserId, DateTime? DueDate, PlanResponse Plan);

public class GetProjectRoadmapQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetProjectRoadmapQuery, IReadOnlyList<RoadmapTaskResponse>>
{
    private const int MaxTasks = 50;

    public async Task<IReadOnlyList<RoadmapTaskResponse>> Handle(
        GetProjectRoadmapQuery request, CancellationToken cancellationToken)
    {
        var tasks = await db.Tasks.AsNoTracking()
            .Where(t => t.ProjectId == request.ProjectId && db.PlanSteps.Any(s => s.TaskId == t.Id))
            .OrderBy(t => t.Status == TaskItemStatus.Done).ThenBy(t => t.DueDate == null).ThenBy(t => t.DueDate).ThenBy(t => t.Id)
            .Take(MaxTasks)
            .ToListAsync(cancellationToken);

        var ids = tasks.Select(t => t.Id).ToList();
        var steps = (await db.PlanSteps.AsNoTracking().Where(s => ids.Contains(s.TaskId)).ToListAsync(cancellationToken))
            .ToLookup(s => s.TaskId);

        return tasks
            .Select(t => new RoadmapTaskResponse(
                t.Id, t.Title, t.Status.ToString(), t.AssigneeUserId, t.DueDate, PlanLoader.ToResponse(t, steps[t.Id].ToList())))
            .ToList();
    }
}
