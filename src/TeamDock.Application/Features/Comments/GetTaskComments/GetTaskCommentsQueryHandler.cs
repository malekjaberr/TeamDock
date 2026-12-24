using TeamDock.Application.Features.Comments.CreateComment;

namespace TeamDock.Application.Features.Comments.GetTaskComments;

public class GetTaskCommentsQueryHandler(IApplicationDbContext db, IIdentityService identityService)
    : IRequestHandler<GetTaskCommentsQuery, PagedResult<CommentResponse>>
{
    public async Task<PagedResult<CommentResponse>> Handle(
        GetTaskCommentsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Comments.AsNoTracking().Where(c => c.TaskId == request.TaskId);
        var total = await query.CountAsync(cancellationToken);

        var comments = await query
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(cancellationToken);

        var commentIds = comments.Select(c => c.Id).ToList();
        var mentions = await db.CommentMentions.AsNoTracking()
            .Where(m => commentIds.Contains(m.CommentId))
            .ToListAsync(cancellationToken);

        var users = await identityService.GetUsersByIdsAsync(
            comments.Select(c => c.AuthorUserId).Concat(mentions.Select(m => m.UserId)), cancellationToken);

        var items = comments
            .Select(c => new CommentResponse(
                c.Id, c.TaskId, c.AuthorUserId,
                users.TryGetValue(c.AuthorUserId, out var author) ? author.DisplayName : "Unknown",
                c.Content, c.CreatedAt, c.UpdatedAt,
                mentions
                    .Where(m => m.CommentId == c.Id && users.ContainsKey(m.UserId))
                    .Select(m => new MentionResponse(m.UserId, users[m.UserId].DisplayName))
                    .ToList()))
            .ToList();

        return new PagedResult<CommentResponse>(items, request.Page, request.PageSize, total);
    }
}
