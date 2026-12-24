using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Infrastructure.Persistence;

namespace TeamDock.Infrastructure.Files;

public class StoredFile
{
    public Guid FileId { get; set; }
    public byte[] Content { get; set; } = [];
}

/// Keeps the bytes in PostgreSQL: free hosts lose their disk on every restart, and the file is
/// saved in the same transaction as its metadata. Swap IFileStorage for S3 when files get large.
public class DatabaseFileStorage(ApplicationDbContext db, IConfiguration configuration) : IFileStorage
{
    public async Task SaveAsync(Guid fileId, byte[] content, CancellationToken cancellationToken)
    {
        // Protects a small hosted database from being filled by uploads. 0 means no limit.
        var limit = configuration.GetValue<long>("Files:MaxTotalMegabytes") * 1024 * 1024;
        if (limit > 0)
        {
            var used = await db.ProjectFiles.SumAsync(f => f.Size, cancellationToken);
            if (used + content.Length > limit)
                throw new ConflictException("The server has no storage left for files.");
        }

        db.StoredFiles.Add(new StoredFile { FileId = fileId, Content = content });
    }

    public Task<byte[]?> ReadAsync(Guid fileId, CancellationToken cancellationToken) =>
        db.StoredFiles.AsNoTracking()
            .Where(f => f.FileId == fileId)
            .Select(f => f.Content)
            .FirstOrDefaultAsync(cancellationToken);
}
