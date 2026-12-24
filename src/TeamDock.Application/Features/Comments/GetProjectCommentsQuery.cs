namespace TeamDock.Application.Features.Comments;

/// The newest comments of all tasks in the project.
public record GetProjectCommentsQuery(Guid ProjectId, int Page, int PageSize)
    : IRequest<PagedResult<ProjectCommentResponse>>, IRequireProjectMember;

public record ProjectCommentResponse(
    Guid Id, Guid TaskId, string TaskTitle, string AuthorDisplayName, string Content, DateTime CreatedAt,
    IReadOnlyList<MentionResponse> Mentions);

public class GetProjectCommentsQueryValidator : AbstractValidator<GetProjectCommentsQuery>
{
    public GetProjectCommentsQueryValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 50);
    }
}

public class GetProjectCommentsQueryHandler(IApplicationDbContext db, IIdentityService identityService)
    : IRequestHandler<GetProjectCommentsQuery, PagedResult<ProjectCommentResponse>>
{
    public async Task<PagedResult<ProjectCommentResponse>> Handle(
        GetProjectCommentsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Comments.AsNoTracking()
            .Join(db.Tasks.Where(t => t.ProjectId == request.ProjectId), c => c.TaskId, t => t.Id,
                (c, t) => new { Comment = c, t.Title });

        var total = await query.CountAsync(cancellationToken);
        var rows = await query
            .OrderByDescending(x => x.Comment.CreatedAt).ThenByDescending(x => x.Comment.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(cancellationToken);

        var ids = rows.Select(r => r.Comment.Id).ToList();
        var mentions = await db.CommentMentions.AsNoTracking()
            .Where(m => ids.Contains(m.CommentId)).ToListAsync(cancellationToken);
        var users = await identityService.GetUsersByIdsAsync(
            rows.Select(r => r.Comment.AuthorUserId).Concat(mentions.Select(m => m.UserId)), cancellationToken);

        var items = rows
            .Select(r => new ProjectCommentResponse(
                r.Comment.Id, r.Comment.TaskId, r.Title,
                users.TryGetValue(r.Comment.AuthorUserId, out var author) ? author.DisplayName : "Unknown",
                r.Comment.Content, r.Comment.CreatedAt,
                mentions.Where(m => m.CommentId == r.Comment.Id && users.ContainsKey(m.UserId))
                    .Select(m => new MentionResponse(m.UserId, users[m.UserId].DisplayName)).ToList()))
            .ToList();

        return new PagedResult<ProjectCommentResponse>(items, request.Page, request.PageSize, total);
    }
}
