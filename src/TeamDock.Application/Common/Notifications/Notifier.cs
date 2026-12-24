using TeamDock.Domain.Notifications;

namespace TeamDock.Application.Common.Notifications;

public class Notifier(
    IApplicationDbContext db,
    IIdentityService identityService,
    IEmailQueue emailQueue,
    IAppLinks links) : INotifier
{
    public async Task NotifyAsync(
        IEnumerable<Guid?> recipients, NotificationEvent notification, CancellationToken cancellationToken,
        bool allowEmail = true)
    {
        var ids = recipients
            .OfType<Guid>()
            .Where(id => id != notification.ActorUserId)
            .Distinct()
            .ToList();

        // Someone who left keeps no window into the workspace. Membership events are the
        // exception: an invited person is not a member yet.
        if (notification.Type != NotificationType.WorkspaceMembership && ids.Count > 0)
        {
            ids = await db.WorkspaceMemberships
                .Where(m => m.WorkspaceId == notification.WorkspaceId && ids.Contains(m.UserId))
                .Select(m => m.UserId)
                .ToListAsync(cancellationToken);
        }

        if (ids.Count == 0)
            return;

        var preferences = await db.NotificationPreferences
            .AsNoTracking()
            .Where(p => p.Type == notification.Type && ids.Contains(p.UserId))
            .ToDictionaryAsync(p => p.UserId, cancellationToken);

        foreach (var id in ids.Where(id => preferences.GetValueOrDefault(id)?.InApp ?? NotificationPreference.DefaultInApp))
        {
            db.Notifications.Add(Notification.Create(
                id, notification.Type, notification.Message,
                notification.WorkspaceId, notification.ProjectId, notification.TaskId));
        }

        if (!allowEmail || !emailQueue.IsEnabled)
            return;

        var emailIds = ids
            .Where(id => preferences.GetValueOrDefault(id)?.Email ?? NotificationPreference.DefaultEmail)
            .ToList();
        if (emailIds.Count == 0)
            return;

        var users = await identityService.GetUsersByIdsAsync(emailIds, cancellationToken);
        var link = notification.ProjectId.HasValue
            ? links.Project(notification.ProjectId.Value, notification.TaskId)
            : links.Invitations();

        foreach (var user in users.Values.Where(u => u.EmailConfirmed))
        {
            emailQueue.Enqueue(user.Email, new EmailContent(
                notification.Message,
                "New activity in TeamDock",
                notification.Message + "\nYou can choose which emails you receive in Settings.",
                "Open TeamDock",
                link));
        }
    }
}
