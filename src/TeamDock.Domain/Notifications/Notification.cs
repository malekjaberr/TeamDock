namespace TeamDock.Domain.Notifications;

public enum NotificationType
{
    TaskAssigned = 1,
    CommentAdded = 2,
    TaskStatusChanged = 3,
    Mentioned = 4,

    /// Invitations, their answers and ownership transfers.
    WorkspaceMembership = 5
}

public class Notification
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public NotificationType Type { get; private set; }
    public string Message { get; private set; } = string.Empty;
    public Guid WorkspaceId { get; private set; }
    public Guid? ProjectId { get; private set; }
    public Guid? TaskId { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime? ReadAt { get; private set; }

    private Notification() { }

    public static Notification Create(
        Guid userId, NotificationType type, string message, Guid workspaceId, Guid? projectId, Guid? taskId) => new()
    {
        Id = Guid.CreateVersion7(),
        UserId = userId,
        Type = type,
        Message = message.Length > 500 ? message[..500] : message,
        WorkspaceId = workspaceId,
        ProjectId = projectId,
        TaskId = taskId,
        CreatedAt = DateTime.UtcNow
    };

    public void MarkRead() => ReadAt ??= DateTime.UtcNow;
}

/// A missing row means the defaults: in the app yes, by email no.
public class NotificationPreference
{
    public const bool DefaultInApp = true;
    public const bool DefaultEmail = false;

    public Guid UserId { get; private set; }
    public NotificationType Type { get; private set; }
    public bool InApp { get; private set; }
    public bool Email { get; private set; }

    private NotificationPreference() { }

    public static NotificationPreference Create(Guid userId, NotificationType type, bool inApp, bool email) => new()
    {
        UserId = userId,
        Type = type,
        InApp = inApp,
        Email = email
    };

    public void Update(bool inApp, bool email)
    {
        InApp = inApp;
        Email = email;
    }
}
