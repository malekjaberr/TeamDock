using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Comments.DeleteComment;

public class DeleteCommentCommandHandler : IRequestHandler<DeleteCommentCommand>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IWorkspaceContext _context;

    public DeleteCommentCommandHandler(
        IApplicationDbContext db,
        ICurrentUser currentUser,
        IWorkspaceContext context)
    {
        _db = db;
        _currentUser = currentUser;
        _context = context;
    }

    public async Task Handle(
        DeleteCommentCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var comment = await _db.Comments
            .FirstOrDefaultAsync(c => c.Id == request.CommentId, cancellationToken)
            ?? throw new NotFoundException("Comment not found.");

        var isOwner = _context.Membership.Role == WorkspaceRole.Owner;

        if (!comment.CanBeDeletedBy(userId, isOwner))
            throw new ForbiddenException("Only the author or the workspace owner can delete this comment.");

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

        _db.Comments.Remove(comment);
        await _db.SaveChangesAsync(cancellationToken);
    }
}