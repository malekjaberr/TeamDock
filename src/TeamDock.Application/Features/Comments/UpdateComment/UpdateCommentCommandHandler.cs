using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Comments.CreateComment;

namespace TeamDock.Application.Features.Comments.UpdateComment;

public class UpdateCommentCommandHandler : IRequestHandler<UpdateCommentCommand, CommentResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IIdentityService _identityService;

    public UpdateCommentCommandHandler(
        IApplicationDbContext db,
        ICurrentUser currentUser,
        IIdentityService identityService)
    {
        _db = db;
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task<CommentResponse> Handle(
        UpdateCommentCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var comment = await _db.Comments
            .FirstOrDefaultAsync(c => c.Id == request.CommentId, cancellationToken)
            ?? throw new NotFoundException("Comment not found.");

        if (comment.AuthorUserId != userId)
            throw new ForbiddenException("Only the author can edit this comment.");

        var task = await _db.Tasks
            .AsNoTracking()
            .FirstAsync(t => t.Id == comment.TaskId, cancellationToken);

        var project = await _db.Projects
            .AsNoTracking()
            .FirstAsync(p => p.Id == task.ProjectId, cancellationToken);

        var workspaceIsArchived = await _db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == project.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        project.EnsureTasksCanBeModified(workspaceIsArchived);

        comment.Edit(request.Content);
        await _db.SaveChangesAsync(cancellationToken);

        var author = await _identityService.GetProfileAsync(userId, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        return new CommentResponse(
            comment.Id, comment.TaskId, comment.AuthorUserId, author.DisplayName,
            comment.Content, comment.CreatedAt, comment.UpdatedAt);
    }
}