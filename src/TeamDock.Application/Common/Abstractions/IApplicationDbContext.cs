using Microsoft.EntityFrameworkCore;
using TeamDock.Domain.Workspaces;

public interface IApplicationDbContext
{
    DbSet<Workspace> Workspaces { get; }
    DbSet<WorkspaceMembership> WorkspaceMemberships { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}