using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Domain.Auditing;
using TeamDock.Domain.Comments;
using TeamDock.Domain.Files;
using TeamDock.Domain.Labels;
using TeamDock.Domain.Projects;
using TeamDock.Domain.Tasks;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Infrastructure.Persistence;

/// Turns the pending changes of a DbContext into audit entries, so no handler can forget to log.
/// Only the fields listed here are recorded: secrets such as token hashes can never leak into the log.
public class AuditRecorder(ICurrentUser currentUser)
{
    private const int MaxValueLength = 300;

    private readonly Dictionary<Guid, string> _userNames = [];

    public async Task RecordAsync(ApplicationDbContext db, CancellationToken cancellationToken)
    {
        db.ChangeTracker.DetectChanges();

        var entries = db.ChangeTracker.Entries()
            .Where(e => e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .ToList();

        foreach (var entry in entries)
        {
            var audit = await CreateAsync(db, entry, cancellationToken);
            if (audit is not null)
                db.AuditEntries.Add(audit);
        }
    }

    private async Task<AuditEntry?> CreateAsync(
        ApplicationDbContext db, EntityEntry entry, CancellationToken cancellationToken)
    {
        switch (entry.Entity)
        {
            case Workspace w:
                return await BuildAsync(db, entry, w.Id, "Workspace", w.Id, w.Name,
                    ["Name", "Description", "IsArchived"], cancellationToken);

            case WorkspaceMembership m:
                return await BuildAsync(db, entry, m.WorkspaceId, "Member", m.UserId,
                    await UserNameAsync(db, m.UserId, cancellationToken), ["Role"], cancellationToken);

            case WorkspaceInvitation i:
                return await BuildAsync(db, entry, i.WorkspaceId, "Invitation", i.Id, i.Email,
                    ["Status"], cancellationToken);

            case Label l:
                return await BuildAsync(db, entry, l.WorkspaceId, "Label", l.Id, l.Name,
                    ["Name", "Color"], cancellationToken);

            case Project p:
                return await BuildAsync(db, entry, p.WorkspaceId, "Project", p.Id, p.Name,
                    ["Name", "Description", "Status", "Deadline", "IsArchived"], cancellationToken);

            case Folder f:
                return await BuildAsync(db, entry, await WorkspaceOfProjectAsync(db, f.ProjectId, cancellationToken),
                    "Folder", f.Id, f.Name, ["Name", "ParentFolderId"], cancellationToken);

            case ProjectFile f:
                return await BuildAsync(db, entry, await WorkspaceOfProjectAsync(db, f.ProjectId, cancellationToken),
                    "File", f.Id, f.Name, ["Name", "FolderId"], cancellationToken);

            case TaskItem t:
                return await BuildAsync(db, entry, await WorkspaceOfProjectAsync(db, t.ProjectId, cancellationToken),
                    "Task", t.Id, t.Title,
                    ["Title", "Description", "Status", "Priority", "AssigneeUserId", "DueDate"], cancellationToken);

            case Comment c:
                return await ForTaskAsync(db, entry, c.TaskId, "Comment", c.Id, null, ["Content"], cancellationToken);

            case PlanStep s:
                return await ForTaskAsync(db, entry, s.TaskId, "PlanStep", s.Id, s.Title,
                    ["Title", "IsDone", "Position"], cancellationToken);

            case ChecklistItem c:
                return await ForTaskAsync(db, entry, c.TaskId, "ChecklistItem", c.Id, c.Text,
                    ["Text", "IsDone"], cancellationToken);

            case TaskLabel x:
            {
                var task = await TaskAsync(db, x.TaskId, cancellationToken);
                var label = await db.Labels.FindAsync([x.LabelId], cancellationToken);
                var added = entry.State == EntityState.Added;
                return AuditEntry.Create(
                    await WorkspaceOfProjectAsync(db, task.ProjectId, cancellationToken), currentUser.UserId,
                    "Task", x.TaskId.ToString(), task.Title, AuditAction.Updated,
                    [new AuditChange("Label", added ? null : label?.Name, added ? label?.Name : null)]);
            }

            default:
                return null;
        }
    }

    private async Task<AuditEntry?> ForTaskAsync(
        ApplicationDbContext db, EntityEntry entry, Guid taskId, string type, Guid id, string? name,
        string[] fields, CancellationToken cancellationToken)
    {
        var task = await TaskAsync(db, taskId, cancellationToken);
        return await BuildAsync(
            db, entry, await WorkspaceOfProjectAsync(db, task.ProjectId, cancellationToken),
            type, id, name is null ? task.Title : $"{name} ({task.Title})", fields, cancellationToken);
    }

    private async Task<AuditEntry?> BuildAsync(
        ApplicationDbContext db, EntityEntry entry, Guid workspaceId, string type, Guid id, string name,
        string[] fields, CancellationToken cancellationToken)
    {
        var changes = new List<AuditChange>();
        foreach (var field in fields)
        {
            var property = entry.Property(field);
            var before = entry.State == EntityState.Added
                ? null
                : await FormatAsync(db, field, property.OriginalValue, cancellationToken);
            var after = entry.State == EntityState.Deleted
                ? null
                : await FormatAsync(db, field, property.CurrentValue, cancellationToken);

            if (before != after)
                changes.Add(new AuditChange(DisplayName(field), before, after));
        }

        var action = entry.State switch
        {
            EntityState.Added => AuditAction.Created,
            EntityState.Deleted => AuditAction.Deleted,
            _ => AuditAction.Updated
        };

        if (action == AuditAction.Updated)
        {
            if (changes.Count == 0)
                return null;

            var archived = changes.FirstOrDefault(c => c.Field == "Archived");
            if (archived is not null)
                action = archived.NewValue == "Yes" ? AuditAction.Archived : AuditAction.Restored;
        }

        return AuditEntry.Create(
            workspaceId, currentUser.UserId, type, id.ToString(), Truncate(name)!, action, changes);
    }

    private static string DisplayName(string field) => field switch
    {
        "AssigneeUserId" => "Assignee",
        "FolderId" => "Folder",
        "ParentFolderId" => "Parent folder",
        "IsArchived" => "Archived",
        "IsDone" => "Done",
        "DueDate" => "Due date",
        _ => field
    };

    private async Task<string?> FormatAsync(
        ApplicationDbContext db, string field, object? value, CancellationToken cancellationToken) =>
        value switch
        {
            null => null,
            bool b => b ? "Yes" : "No",
            DateTime d => d.ToUniversalTime().ToString("yyyy-MM-dd HH:mm 'UTC'", CultureInfo.InvariantCulture),
            Guid id when field == "AssigneeUserId" => await UserNameAsync(db, id, cancellationToken),
            Guid id => Truncate((await db.Folders.FindAsync([id], cancellationToken))?.Name),
            _ => Truncate(value.ToString())
        };

    private static string? Truncate(string? value) =>
        value?.Length > MaxValueLength ? value[..MaxValueLength] + "…" : value;

    /// Remembered per request: a member who leaves may have hundreds of tasks.
    private async Task<string> UserNameAsync(
        ApplicationDbContext db, Guid userId, CancellationToken cancellationToken)
    {
        if (!_userNames.TryGetValue(userId, out var name))
        {
            name = await db.Users.AsNoTracking()
                .Where(u => u.Id == userId)
                .Select(u => u.DisplayName)
                .FirstOrDefaultAsync(cancellationToken) ?? "Unknown";
            _userNames[userId] = name;
        }
        return name;
    }

    // FindAsync looks at tracked entities first, which also covers rows that are not saved yet.
    private static async Task<TaskItem> TaskAsync(
        ApplicationDbContext db, Guid taskId, CancellationToken cancellationToken) =>
        (await db.Tasks.FindAsync([taskId], cancellationToken))!;

    private static async Task<Guid> WorkspaceOfProjectAsync(
        ApplicationDbContext db, Guid projectId, CancellationToken cancellationToken) =>
        (await db.Projects.FindAsync([projectId], cancellationToken))!.WorkspaceId;
}
