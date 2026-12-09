using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Projects.GetProjectSummary;

public class GetProjectSummaryQueryHandler
    : IRequestHandler<GetProjectSummaryQuery, ProjectSummaryResponse>
{
    private const int DueSoonDays = 7;

    private readonly IApplicationDbContext _db;

    public GetProjectSummaryQueryHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<ProjectSummaryResponse> Handle(
        GetProjectSummaryQuery request,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var soon = now.AddDays(DueSoonDays);

        // One aggregate query: the database counts, nothing is loaded into memory.
        // With no tasks the group is empty, so FirstOrDefault returns null.
        var stats = await _db.Tasks
            .AsNoTracking()
            .Where(t => t.ProjectId == request.ProjectId)
            .GroupBy(_ => 1)
            .Select(g => new
            {
                Total = g.Count(),
                Todo = g.Count(t => t.Status == TaskItemStatus.Todo),
                InProgress = g.Count(t => t.Status == TaskItemStatus.InProgress),
                Done = g.Count(t => t.Status == TaskItemStatus.Done),
                Overdue = g.Count(t => t.Status != TaskItemStatus.Done
                                       && t.DueDate != null && t.DueDate < now),
                DueSoon = g.Count(t => t.Status != TaskItemStatus.Done
                                       && t.DueDate != null && t.DueDate >= now && t.DueDate <= soon),
                UnassignedOpen = g.Count(t => t.Status != TaskItemStatus.Done
                                              && t.AssigneeUserId == null)
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (stats is null)
            return new ProjectSummaryResponse(0, 0, 0, 0, 0, 0, 0, 0);

        var percent = (int)Math.Round(stats.Done * 100.0 / stats.Total);

        return new ProjectSummaryResponse(
            stats.Total, stats.Todo, stats.InProgress, stats.Done,
            percent, stats.Overdue, stats.DueSoon, stats.UnassignedOpen);
    }
}