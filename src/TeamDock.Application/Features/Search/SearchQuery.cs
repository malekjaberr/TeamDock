namespace TeamDock.Application.Features.Search;

// No marker: results are limited to the caller's own workspaces inside each query.
public record SearchQuery(string Text) : IRequest<SearchResponse>;

public record SearchHit(Guid Id, string Title, string? Context, Guid WorkspaceId, Guid? ProjectId, Guid? TaskId);

public record SearchResponse(
    IReadOnlyList<SearchHit> Workspaces,
    IReadOnlyList<SearchHit> Projects,
    IReadOnlyList<SearchHit> Tasks,
    IReadOnlyList<SearchHit> Comments,
    IReadOnlyList<SearchHit> Files);

public class SearchQueryValidator : AbstractValidator<SearchQuery>
{
    public SearchQueryValidator()
    {
        RuleFor(x => x.Text)
            .Must(t => t is not null && t.Trim().Length >= 2).WithMessage("Type at least 2 characters.")
            .MaximumLength(100);
    }
}

public class SearchQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<SearchQuery, SearchResponse>
{
    private const int PerGroup = 10;

    public async Task<SearchResponse> Handle(SearchQuery request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var term = request.Text.Trim().ToLower();

        var workspaces = db.Workspaces.AsNoTracking()
            .Where(w => db.WorkspaceMemberships.Any(m => m.WorkspaceId == w.Id && m.UserId == me));

        var projects =
            from p in db.Projects.AsNoTracking()
            join w in workspaces on p.WorkspaceId equals w.Id
            select new { Project = p, WorkspaceName = w.Name };

        var tasks =
            from t in db.Tasks.AsNoTracking()
            join x in projects on t.ProjectId equals x.Project.Id
            select new { Task = t, x.Project };

        var workspaceHits = await workspaces
            .Where(w => w.Name.ToLower().Contains(term) || (w.Description != null && w.Description.ToLower().Contains(term)))
            .OrderBy(w => w.Name).Take(PerGroup)
            .Select(w => new SearchHit(w.Id, w.Name, w.Description, w.Id, null, null))
            .ToListAsync(cancellationToken);

        var projectHits = await projects
            .Where(x => x.Project.Name.ToLower().Contains(term)
                        || (x.Project.Description != null && x.Project.Description.ToLower().Contains(term)))
            .OrderByDescending(x => x.Project.CreatedAt).Take(PerGroup)
            .Select(x => new SearchHit(
                x.Project.Id, x.Project.Name, x.WorkspaceName, x.Project.WorkspaceId, x.Project.Id, null))
            .ToListAsync(cancellationToken);

        var taskHits = await tasks
            .Where(x => x.Task.Title.ToLower().Contains(term)
                        || (x.Task.Description != null && x.Task.Description.ToLower().Contains(term)))
            .OrderByDescending(x => x.Task.CreatedAt).Take(PerGroup)
            .Select(x => new SearchHit(
                x.Task.Id, x.Task.Title, x.Project.Name, x.Project.WorkspaceId, x.Project.Id, x.Task.Id))
            .ToListAsync(cancellationToken);

        var commentHits = await db.Comments.AsNoTracking()
            .Join(tasks, c => c.TaskId, x => x.Task.Id, (c, x) => new { Comment = c, x.Task, x.Project })
            .Where(x => x.Comment.Content.ToLower().Contains(term))
            .OrderByDescending(x => x.Comment.CreatedAt).Take(PerGroup)
            .Select(x => new SearchHit(
                x.Comment.Id, x.Comment.Content, x.Task.Title, x.Project.WorkspaceId, x.Project.Id, x.Task.Id))
            .ToListAsync(cancellationToken);

        var fileHits = await db.ProjectFiles.AsNoTracking()
            .Join(projects, f => f.ProjectId, x => x.Project.Id, (f, x) => new { File = f, x.Project })
            .Where(x => x.File.Name.ToLower().Contains(term))
            .OrderByDescending(x => x.File.CreatedAt).Take(PerGroup)
            .Select(x => new SearchHit(
                x.File.Id, x.File.Name, x.Project.Name, x.Project.WorkspaceId, x.Project.Id, null))
            .ToListAsync(cancellationToken);

        return new SearchResponse(workspaceHits, projectHits, taskHits, commentHits, fileHits);
    }
}
