using Microsoft.EntityFrameworkCore;
using TeamDock.Domain.Projects;
using TeamDock.Domain.Tasks;
using TeamDock.Domain.Workspaces;

public interface IApplicationDbContext
{
    DbSet<Workspace> Workspaces { get; }
    DbSet<WorkspaceMembership> WorkspaceMemberships { get; }
    DbSet<Project> Projects { get; }
    DbSet<TaskItem> Tasks { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}