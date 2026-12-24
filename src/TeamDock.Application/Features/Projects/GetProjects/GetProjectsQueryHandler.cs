using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Projects.CreateProject;

using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Projects.GetProjects;

public class GetProjectsQueryHandler
    : IRequestHandler<GetProjectsQuery, PagedResult<ProjectResponse>>
{
    private readonly IApplicationDbContext _db;

    public GetProjectsQueryHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResult<ProjectResponse>> Handle(
        GetProjectsQuery request,
        CancellationToken cancellationToken)
    {
        var query = _db.Projects
            .AsNoTracking()
            .Where(p => p.WorkspaceId == request.WorkspaceId);

        if (!request.IncludeArchived)
            query = query.Where(p => !p.IsArchived);

        if (request.Status.HasValue)
            query = query.Where(p => p.Status == request.Status.Value);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(term));
        }

        var total = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(p => p.CreatedAt)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(p => new ProjectResponse(
                p.Id,
                p.WorkspaceId,
                p.Name,
                p.Description,
                p.Status.ToString(),
                p.Deadline,
                p.CreatedAt,
                p.IsArchived,
                _db.Tasks.Count(t => t.ProjectId == p.Id),
                _db.Tasks.Count(t => t.ProjectId == p.Id && t.Status == TaskItemStatus.Done)))
            .ToListAsync(cancellationToken);

        return new PagedResult<ProjectResponse>(items, request.Page, request.PageSize, total);
    }
}