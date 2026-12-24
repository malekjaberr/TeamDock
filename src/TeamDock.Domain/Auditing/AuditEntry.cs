namespace TeamDock.Domain.Auditing;

public enum AuditAction
{
    Created = 1,
    Updated = 2,
    Deleted = 3,
    Archived = 4,
    Restored = 5
}

public record AuditChange(string Field, string? OldValue, string? NewValue);

/// Append-only: entries are never updated or deleted by the application.
public class AuditEntry
{
    public Guid Id { get; private set; }
    public Guid WorkspaceId { get; private set; }
    public Guid? ActorUserId { get; private set; }
    public string EntityType { get; private set; } = string.Empty;
    public string EntityId { get; private set; } = string.Empty;
    public string EntityName { get; private set; } = string.Empty;
    public AuditAction Action { get; private set; }
    public List<AuditChange> Changes { get; private set; } = [];
    public DateTime CreatedAt { get; private set; }

    private AuditEntry() { }

    public static AuditEntry Create(
        Guid workspaceId, Guid? actorUserId, string entityType, string entityId,
        string entityName, AuditAction action, List<AuditChange> changes) => new()
    {
        Id = Guid.CreateVersion7(),
        WorkspaceId = workspaceId,
        ActorUserId = actorUserId,
        EntityType = entityType,
        EntityId = entityId,
        EntityName = entityName,
        Action = action,
        Changes = changes,
        CreatedAt = DateTime.UtcNow
    };
}
