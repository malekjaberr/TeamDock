using System.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Domain.Auditing;
using TeamDock.Domain.Comments;
using TeamDock.Domain.Files;
using TeamDock.Domain.Identity;
using TeamDock.Domain.Labels;
using TeamDock.Domain.Notifications;
using TeamDock.Domain.Projects;
using TeamDock.Domain.Tasks;
using TeamDock.Domain.Workspaces;
using TeamDock.Infrastructure.Email;
using TeamDock.Infrastructure.Files;
using TeamDock.Infrastructure.Identity;

namespace TeamDock.Infrastructure.Persistence;

public class ApplicationDbContext(
    DbContextOptions<ApplicationDbContext> options, AuditRecorder audit, OutboxSignal outboxSignal)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options), IApplicationDbContext
{
    public DbSet<Workspace> Workspaces => Set<Workspace>();
    public DbSet<WorkspaceMembership> WorkspaceMemberships => Set<WorkspaceMembership>();
    public DbSet<WorkspaceInvitation> WorkspaceInvitations => Set<WorkspaceInvitation>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<PlanStep> PlanSteps => Set<PlanStep>();
    public DbSet<ChecklistItem> ChecklistItems => Set<ChecklistItem>();
    public DbSet<Label> Labels => Set<Label>();
    public DbSet<TaskLabel> TaskLabels => Set<TaskLabel>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<CommentMention> CommentMentions => Set<CommentMention>();
    public DbSet<Folder> Folders => Set<Folder>();
    public DbSet<ProjectFile> ProjectFiles => Set<ProjectFile>();
    public DbSet<StoredFile> StoredFiles => Set<StoredFile>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<NotificationPreference> NotificationPreferences => Set<NotificationPreference>();
    public DbSet<OutgoingEmail> OutgoingEmails => Set<OutgoingEmail>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<UserActionToken> UserActionTokens => Set<UserActionToken>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        await audit.RecordAsync(this, cancellationToken);
        var hasEmail = ChangeTracker.Entries<OutgoingEmail>().Any(e => e.State == EntityState.Added);

        try
        {
            var count = await base.SaveChangesAsync(cancellationToken);
            if (hasEmail)
                outboxSignal.Notify();
            return count;
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException("Someone else changed this at the same time. Reload and try again.");
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is Npgsql.PostgresException { SqlState: "23505" })
        {
            throw new ConflictException("The resource already exists.");
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is Npgsql.PostgresException { SqlState: "23503" })
        {
            throw new ConflictException("Something this depends on was just deleted. Reload and try again.");
        }
    }

    public async Task<T> WithLockAsync<T>(Guid key, Func<Task<T>> action, CancellationToken cancellationToken)
    {
        var bytes = key.ToByteArray();
        var lockId = BitConverter.ToInt64(bytes, 0) ^ BitConverter.ToInt64(bytes, 8);

        // Read committed: queries after the lock must see what the previous holder saved.
        await using var transaction = await Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);
        await Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({lockId})", cancellationToken);
        var result = await action();
        await transaction.CommitAsync(cancellationToken);
        return result;
    }
}
