using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Domain.Comments;

namespace TeamDock.Application.Features.Comments.CreateComment;

public class CreateCommentCommandHandler : IRequestHandler<CreateCommentCommand, CommentResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IIdentityService _identityService;

    public CreateCommentCommandHandler(
        IApplicationDbContext db,
        ICurrentUser currentUser,
        IIdentityService identityService)
    {
        _db = db;
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task<CommentResponse> Handle(
        CreateCommentCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var task = await _db.Tasks
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == request.TaskId, cancellationToken)
            ?? throw new NotFoundException("Task not found.");

        var project = await _db.Projects
            .AsNoTracking()
            .FirstAsync(p => p.Id == task.ProjectId, cancellationToken);

        var workspaceIsArchived = await _db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == project.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        project.EnsureTasksCanBeModified(workspaceIsArchived);

        var comment = Comment.Create(task.Id, userId, request.Content);

        _db.Comments.Add(comment);
        await _db.SaveChangesAsync(cancellationToken);

        var author = await _identityService.GetProfileAsync(userId, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        return new CommentResponse(
            comment.Id, comment.TaskId, comment.AuthorUserId, author.DisplayName,
            comment.Content, comment.CreatedAt, comment.UpdatedAt);
    }
}