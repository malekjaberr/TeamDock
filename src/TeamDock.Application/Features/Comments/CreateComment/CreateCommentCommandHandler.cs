using TeamDock.Domain.Comments;
using TeamDock.Domain.Notifications;

namespace TeamDock.Application.Features.Comments.CreateComment;

public class CreateCommentCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService, INotifier notifier)
    : IRequestHandler<CreateCommentCommand, CommentResponse>
{
    public async Task<CommentResponse> Handle(CreateCommentCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var (task, project) = await db.GetWritableTaskAsync(request.TaskId, cancellationToken);
        var author = await identityService.GetProfileAsync(me, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        var mentions = await db.ResolveMentionsAsync(
            identityService, project.WorkspaceId, request.Content, request.MentionedUserIds, cancellationToken);

        var earlierAuthors = await db.Comments
            .Where(c => c.TaskId == task.Id)
            .Select(c => c.AuthorUserId)
            .Distinct()
            .ToListAsync(cancellationToken);

        var comment = Comment.Create(task.Id, me, request.Content);
        db.Comments.Add(comment);
        db.CommentMentions.AddRange(mentions.ToEntities(comment.Id));

        // One notification per person: a mention replaces the general "new comment" one.
        var mentioned = mentions.Select(m => (Guid?)m.UserId).ToList();
        await notifier.NotifyAsync(
            mentioned,
            new NotificationEvent(
                NotificationType.Mentioned, me,
                $"{author.DisplayName} mentioned you in \"{task.Title}\".",
                project.WorkspaceId, project.Id, task.Id),
            cancellationToken);

        await notifier.NotifyAsync(
            earlierAuthors.Select(id => (Guid?)id).Append(task.AssigneeUserId).Except(mentioned),
            new NotificationEvent(
                NotificationType.CommentAdded, me,
                $"{author.DisplayName} commented on \"{task.Title}\".",
                project.WorkspaceId, project.Id, task.Id),
            cancellationToken);

        await db.SaveChangesAsync(cancellationToken);

        return new CommentResponse(
            comment.Id, comment.TaskId, comment.AuthorUserId, author.DisplayName,
            comment.Content, comment.CreatedAt, comment.UpdatedAt, mentions);
    }
}
