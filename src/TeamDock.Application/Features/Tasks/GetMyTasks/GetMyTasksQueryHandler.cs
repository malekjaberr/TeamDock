using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Common.Models;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.GetMyTasks;

public class GetMyTasksQueryHandler
    : IRequestHandler<GetMyTasksQuery, PagedResult<MyTaskResponse>>
{
    private const int ThisWeekDays = 7;

    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public GetMyTasksQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<PagedResult<MyTaskResponse>> Handle(
        GetMyTasksQuery request,
        CancellationToken cancellationToken)
    {
        var me = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var now = DateTime.UtcNow;

        // Only my tasks, and only in workspaces where I am still a member.
        var query =
            from t in _db.Tasks.AsNoTracking()
            join p in _db.Projects on t.ProjectId equals p.Id
            join w in _db.Workspaces on p.WorkspaceId equals w.Id
            join m in _db.WorkspaceMemberships on w.Id equals m.WorkspaceId
            where t.AssigneeUserId == me && m.UserId == me
            select new { Task = t, Project = p, Workspace = w };

        if (request.Status.HasValue)
            query = query.Where(x => x.Task.Status == request.Status.Value);
        else if (!request.IncludeCompleted)
            query = query.Where(x => x.Task.Status != TaskItemStatus.Done);

        if (request.Priority.HasValue)
            query = query.Where(x => x.Task.Priority == request.Priority.Value);

        if (request.WorkspaceId.HasValue)
            query = query.Where(x => x.Workspace.Id == request.WorkspaceId.Value);

        if (!request.IncludeArchived)
            query = query.Where(x => !x.Project.IsArchived && !x.Workspace.IsArchived);

        if (request.Due == MyTasksDue.Overdue)
        {
            query = query.Where(x => x.Task.Status != TaskItemStatus.Done
                                     && x.Task.DueDate != null && x.Task.DueDate < now);
        }
        else if (request.Due == MyTasksDue.ThisWeek)
        {
            var weekEnd = now.AddDays(ThisWeekDays);
            query = query.Where(x => x.Task.Status != TaskItemStatus.Done
                                     && x.Task.DueDate != null
                                     && x.Task.DueDate >= now && x.Task.DueDate <= weekEnd);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(x => x.Task.Title.ToLower().Contains(term));
        }

        var total = await query.CountAsync(cancellationToken);

        // Nearest due date first, tasks without a due date last, then higher priority.
        var items = await query
            .OrderBy(x => x.Task.DueDate == null)
            .ThenBy(x => x.Task.DueDate)
            .ThenByDescending(x =>
                x.Task.Priority == TaskItemPriority.High ? 3 :
                x.Task.Priority == TaskItemPriority.Medium ? 2 : 1)
            .ThenBy(x => x.Task.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(x => new MyTaskResponse(
                x.Task.Id,
                x.Project.Id,
                x.Project.Name,
                x.Workspace.Id,
                x.Workspace.Name,
                x.Task.Title,
                x.Task.Status.ToString(),
                x.Task.Priority.ToString(),
                x.Task.DueDate,
                x.Task.CreatedAt,
                x.Project.IsArchived || x.Workspace.IsArchived,
                _db.PlanSteps.Count(s => s.TaskId == x.Task.Id && s.IsDone),
                _db.PlanSteps.Count(s => s.TaskId == x.Task.Id),
                _db.Comments.Count(c => c.TaskId == x.Task.Id)))
            .ToListAsync(cancellationToken);

        return new PagedResult<MyTaskResponse>(items, request.Page, request.PageSize, total);
    }
}