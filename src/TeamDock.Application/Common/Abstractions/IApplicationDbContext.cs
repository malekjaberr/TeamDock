using Microsoft.EntityFrameworkCore;
using TeamDock.Domain.Auditing;
using TeamDock.Domain.Comments;
using TeamDock.Domain.Files;
using TeamDock.Domain.Identity;
using TeamDock.Domain.Labels;
using TeamDock.Domain.Notifications;
using TeamDock.Domain.Projects;
using TeamDock.Domain.Tasks;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Common.Abstractions;

public interface IApplicationDbContext
{
    DbSet<Workspace> Workspaces { get; }
    DbSet<WorkspaceMembership> WorkspaceMemberships { get; }
    DbSet<WorkspaceInvitation> WorkspaceInvitations { get; }
    DbSet<Project> Projects { get; }
    DbSet<TaskItem> Tasks { get; }
    DbSet<PlanStep> PlanSteps { get; }
    DbSet<ChecklistItem> ChecklistItems { get; }
    DbSet<Label> Labels { get; }
    DbSet<TaskLabel> TaskLabels { get; }
    DbSet<Comment> Comments { get; }
    DbSet<CommentMention> CommentMentions { get; }
    DbSet<Folder> Folders { get; }
    DbSet<ProjectFile> ProjectFiles { get; }
    DbSet<AuditEntry> AuditEntries { get; }
    DbSet<Notification> Notifications { get; }
    DbSet<NotificationPreference> NotificationPreferences { get; }
    DbSet<OutgoingEmail> OutgoingEmails { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<UserActionToken> UserActionTokens { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);

    /// Runs the action in a transaction, one caller at a time per key. For rules that span
    /// several rows (quotas, folder trees) and cannot be expressed as a constraint.
    Task<T> WithLockAsync<T>(Guid key, Func<Task<T>> action, CancellationToken cancellationToken);
}
