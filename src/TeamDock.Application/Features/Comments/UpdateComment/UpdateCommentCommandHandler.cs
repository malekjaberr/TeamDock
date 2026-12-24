using TeamDock.Application.Features.Comments.CreateComment;
using TeamDock.Domain.Notifications;

namespace TeamDock.Application.Features.Comments.UpdateComment;

public class UpdateCommentCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService, INotifier notifier)
    : IRequestHandler<UpdateCommentCommand, CommentResponse>
{
    public async Task<CommentResponse> Handle(UpdateCommentCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var comment = await db.Comments.FirstOrDefaultAsync(c => c.Id == request.CommentId, cancellationToken)
            ?? throw new NotFoundException("Comment not found.");

        if (comment.AuthorUserId != me)
            throw new ForbiddenException("Only the author can edit this comment.");

        var (task, project) = await db.GetWritableTaskAsync(comment.TaskId, cancellationToken);
        var author = await identityService.GetProfileAsync(me, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        var existing = await db.CommentMentions.Where(m => m.CommentId == comment.Id).ToListAsync(cancellationToken);
        var existingIds = existing.Select(m => m.UserId).ToHashSet();

        // Someone mentioned earlier may have left since; editing the text must still work.
        var stillMembers = await db.WorkspaceMemberships
            .Where(m => m.WorkspaceId == project.WorkspaceId && existingIds.Contains(m.UserId))
            .Select(m => m.UserId)
            .ToListAsync(cancellationToken);
        var requested = (request.MentionedUserIds ?? [])
            .Where(id => !existingIds.Contains(id) || stillMembers.Contains(id))
            .ToList();

        var mentions = await db.ResolveMentionsAsync(
            identityService, project.WorkspaceId, request.Content, requested, cancellationToken);
        var added = mentions.Where(m => !existingIds.Contains(m.UserId)).ToList();

        comment.Edit(request.Content);
        db.CommentMentions.RemoveRange(existing.Where(e => mentions.All(m => m.UserId != e.UserId)));
        db.CommentMentions.AddRange(added.ToEntities(comment.Id));

        await notifier.NotifyAsync(
            added.Select(m => (Guid?)m.UserId),
            new NotificationEvent(
                NotificationType.Mentioned, me,
                $"{author.DisplayName} mentioned you in \"{task.Title}\".",
                project.WorkspaceId, project.Id, task.Id),
            cancellationToken);

        await db.SaveChangesAsync(cancellationToken);

        return new CommentResponse(
            comment.Id, comment.TaskId, comment.AuthorUserId, author.DisplayName,
            comment.Content, comment.CreatedAt, comment.UpdatedAt, mentions);
    }
}
