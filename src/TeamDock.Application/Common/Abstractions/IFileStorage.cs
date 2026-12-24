namespace TeamDock.Application.Common.Abstractions;

/// Where file bytes live. Metadata, permissions and quotas stay in the application.
public interface IFileStorage
{
    Task SaveAsync(Guid fileId, byte[] content, CancellationToken cancellationToken);

    Task<byte[]?> ReadAsync(Guid fileId, CancellationToken cancellationToken);
}
