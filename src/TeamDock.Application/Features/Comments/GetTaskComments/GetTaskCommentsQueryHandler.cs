using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Comments.CreateComment;

namespace TeamDock.Application.Features.Comments.GetTaskComments;

public class GetTaskCommentsQueryHandler
    : IRequestHandler<GetTaskCommentsQuery, PagedResult<CommentResponse>>
{
    private readonly IApplicationDbContext _db;
    private readonly IIdentityService _identityService;

    public GetTaskCommentsQueryHandler(IApplicationDbContext db, IIdentityService identityService)
    {
        _db = db;
        _identityService = identityService;
    }

    public async Task<PagedResult<CommentResponse>> Handle(
        GetTaskCommentsQuery request,
        CancellationToken cancellationToken)
    {
        var query = _db.Comments
            .AsNoTracking()
            .Where(c => c.TaskId == request.TaskId);

        var total = await query.CountAsync(cancellationToken);

        var comments = await query
            .OrderBy(c => c.CreatedAt)
            .ThenBy(c => c.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(cancellationToken);

        var users = await _identityService.GetUsersByIdsAsync(
            comments.Select(c => c.AuthorUserId), cancellationToken);

        var items = comments
            .Select(c => new CommentResponse(
                c.Id, c.TaskId, c.AuthorUserId,
                users.TryGetValue(c.AuthorUserId, out var u) ? u.DisplayName : "Unknown",
                c.Content, c.CreatedAt, c.UpdatedAt))
            .ToList();

        return new PagedResult<CommentResponse>(items, request.Page, request.PageSize, total);
    }
}