using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.GetTasks;

public class GetTasksQueryHandler
    : IRequestHandler<GetTasksQuery, PagedResult<TaskResponse>>
{
    private readonly IApplicationDbContext _db;

    public GetTasksQueryHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResult<TaskResponse>> Handle(
        GetTasksQuery request,
        CancellationToken cancellationToken)
    {
        var query = _db.Tasks
            .AsNoTracking()
            .Where(t => t.ProjectId == request.ProjectId);

        if (request.Status.HasValue)
            query = query.Where(t => t.Status == request.Status.Value);

        if (request.Priority.HasValue)
            query = query.Where(t => t.Priority == request.Priority.Value);

        if (request.AssigneeUserId.HasValue)
            query = query.Where(t => t.AssigneeUserId == request.AssigneeUserId.Value);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(t => t.Title.ToLower().Contains(term));
        }

        var total = await query.CountAsync(cancellationToken);

        IOrderedQueryable<TaskItem> ordered = (request.SortBy, request.Descending) switch
        {
            (TaskSortBy.DueDate, false) => query.OrderBy(t => t.DueDate == null).ThenBy(t => t.DueDate),
            (TaskSortBy.DueDate, true) => query.OrderBy(t => t.DueDate == null).ThenByDescending(t => t.DueDate),
            (TaskSortBy.Priority, false) => query.OrderBy(t =>
                t.Priority == TaskItemPriority.Low ? 1 :
                t.Priority == TaskItemPriority.Medium ? 2 : 3),
            (TaskSortBy.Priority, true) => query.OrderByDescending(t =>
                t.Priority == TaskItemPriority.Low ? 1 :
                t.Priority == TaskItemPriority.Medium ? 2 : 3),
            (_, false) => query.OrderBy(t => t.CreatedAt),
            (_, true) => query.OrderByDescending(t => t.CreatedAt)
        };

        var items = await ordered
            .ThenBy(t => t.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(t => new TaskResponse(
                t.Id, t.ProjectId, t.Title, t.Description,
                t.Status.ToString(), t.Priority.ToString(),
                t.AssigneeUserId, t.CreatedAt, t.DueDate))
            .ToListAsync(cancellationToken);

        return new PagedResult<TaskResponse>(items, request.Page, request.PageSize, total);
    }
}