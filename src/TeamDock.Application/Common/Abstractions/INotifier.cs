using TeamDock.Domain.Notifications;

namespace TeamDock.Application.Common.Abstractions;

public record NotificationEvent(
    NotificationType Type,
    Guid ActorUserId,
    string Message,
    Guid WorkspaceId,
    Guid? ProjectId = null,
    Guid? TaskId = null);

public interface INotifier
{
    /// Adds in-app notifications and emails to the current unit of work, following each
    /// recipient's preferences. The actor is never notified about their own action.
    Task NotifyAsync(
        IEnumerable<Guid?> recipients, NotificationEvent notification, CancellationToken cancellationToken,
        bool allowEmail = true);
}
