using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Workspaces;

/// Numbers for the home page. No marker: every query starts from the caller's own memberships.
public record GetDashboardQuery : IRequest<DashboardResponse>;

public record WorkspaceStats(Guid WorkspaceId, int Members, int Projects, int OpenTasks, int DoneTasks);

public record DashboardResponse(int Overdue, IReadOnlyList<WorkspaceStats> Workspaces);

public class GetDashboardQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<GetDashboardQuery, DashboardResponse>
{
    public async Task<DashboardResponse> Handle(GetDashboardQuery request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var now = DateTime.UtcNow;

        var workspaces = db.Workspaces.AsNoTracking()
            .Where(w => !w.IsArchived && db.WorkspaceMemberships.Any(m => m.WorkspaceId == w.Id && m.UserId == me));

        var tasks =
            from t in db.Tasks.AsNoTracking()
            join p in db.Projects on t.ProjectId equals p.Id
            join w in workspaces on p.WorkspaceId equals w.Id
            where !p.IsArchived
            select new { Task = t, p.WorkspaceId };

        var stats = await workspaces
            .Select(w => new WorkspaceStats(
                w.Id,
                db.WorkspaceMemberships.Count(m => m.WorkspaceId == w.Id),
                db.Projects.Count(p => p.WorkspaceId == w.Id && !p.IsArchived),
                tasks.Count(x => x.WorkspaceId == w.Id && x.Task.Status != TaskItemStatus.Done),
                tasks.Count(x => x.WorkspaceId == w.Id && x.Task.Status == TaskItemStatus.Done)))
            .ToListAsync(cancellationToken);

        var overdue = await tasks.CountAsync(
            x => x.Task.AssigneeUserId == me && x.Task.Status != TaskItemStatus.Done && x.Task.DueDate < now,
            cancellationToken);

        return new DashboardResponse(overdue, stats);
    }
}
