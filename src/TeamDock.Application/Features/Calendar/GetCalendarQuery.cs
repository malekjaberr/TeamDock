using TeamDock.Domain.Projects;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Calendar;

// Like My tasks: no marker, because membership is part of the query itself.
public record GetCalendarQuery(DateTime From, DateTime To, Guid? WorkspaceId, bool OnlyMine)
    : IRequest<IReadOnlyList<CalendarItemResponse>>;

public record CalendarItemResponse(
    string Kind,
    Guid Id,
    string Title,
    DateTime Date,
    Guid ProjectId,
    string ProjectName,
    string WorkspaceName,
    string Status,
    string? Priority,
    bool IsDone,
    bool IsMine);

public class GetCalendarQueryValidator : AbstractValidator<GetCalendarQuery>
{
    private const int MaxDays = 62;

    public GetCalendarQueryValidator()
    {
        RuleFor(x => x.To).GreaterThan(x => x.From);
        RuleFor(x => x)
            .Must(x => (x.To - x.From).TotalDays <= MaxDays)
            .WithName("To")
            .WithMessage($"The range can be at most {MaxDays} days.");
    }
}

public class GetCalendarQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<GetCalendarQuery, IReadOnlyList<CalendarItemResponse>>
{
    private const int MaxItems = 1000;

    public async Task<IReadOnlyList<CalendarItemResponse>> Handle(
        GetCalendarQuery request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var start = request.From.ToUniversalTime();
        var end = request.To.ToUniversalTime();

        var projects =
            from p in db.Projects.AsNoTracking()
            join w in db.Workspaces on p.WorkspaceId equals w.Id
            join m in db.WorkspaceMemberships on w.Id equals m.WorkspaceId
            where m.UserId == me && !p.IsArchived && !w.IsArchived
                  && (request.WorkspaceId == null || w.Id == request.WorkspaceId)
            select new { Project = p, WorkspaceName = w.Name };

        var tasks = await (
                from t in db.Tasks.AsNoTracking()
                join x in projects on t.ProjectId equals x.Project.Id
                where t.DueDate >= start && t.DueDate < end && (!request.OnlyMine || t.AssigneeUserId == me)
                orderby t.DueDate, t.Id
                select new CalendarItemResponse(
                    "Task", t.Id, t.Title, t.DueDate!.Value, x.Project.Id, x.Project.Name, x.WorkspaceName,
                    t.Status.ToString(), t.Priority.ToString(),
                    t.Status == TaskItemStatus.Done, t.AssigneeUserId == me))
            .Take(MaxItems)
            .ToListAsync(cancellationToken);

        if (request.OnlyMine)
            return tasks;

        var deadlines = await projects
            .Where(x => x.Project.Deadline >= start && x.Project.Deadline < end)
            .OrderBy(x => x.Project.Deadline)
            .Take(MaxItems)
            .Select(x => new CalendarItemResponse(
                "Project", x.Project.Id, x.Project.Name, x.Project.Deadline!.Value,
                x.Project.Id, x.Project.Name, x.WorkspaceName,
                x.Project.Status.ToString(), null, x.Project.Status == ProjectStatus.Completed, false))
            .ToListAsync(cancellationToken);

        return deadlines.Concat(tasks).OrderBy(i => i.Date).ToList();
    }
}
