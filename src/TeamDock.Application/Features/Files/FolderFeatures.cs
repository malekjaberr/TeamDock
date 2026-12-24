using TeamDock.Domain.Files;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Files;

public record FolderResponse(Guid Id, string Name, Guid? ParentFolderId);

public record FileResponse(
    Guid Id, string Name, Guid? FolderId, string ContentType, long Size,
    Guid? UploadedByUserId, string UploadedBy, DateTime CreatedAt);

/// The whole folder tree (small by design) with the files of one folder.
public record FolderContentsResponse(
    IReadOnlyList<FolderResponse> Folders, IReadOnlyList<FileResponse> Files, long UsedBytes, long QuotaBytes);

public record GetFolderContentsQuery(Guid ProjectId, Guid? FolderId)
    : IRequest<FolderContentsResponse>, IRequireProjectMember;

internal static class FileQueries
{
    public static Task<long> GetUsedBytesAsync(
        this IApplicationDbContext db, Guid workspaceId, CancellationToken cancellationToken) =>
        db.ProjectFiles
            .Where(f => db.Projects.Any(p => p.Id == f.ProjectId && p.WorkspaceId == workspaceId))
            .SumAsync(f => f.Size, cancellationToken);

    public static async Task EnsureFolderExistsAsync(
        this IApplicationDbContext db, Guid projectId, Guid? folderId, CancellationToken cancellationToken)
    {
        if (folderId.HasValue && !await db.Folders.AnyAsync(
                f => f.Id == folderId && f.ProjectId == projectId, cancellationToken))
            throw new NotFoundException("Folder not found.");
    }
}

public class GetFolderContentsQueryHandler(
    IApplicationDbContext db, IWorkspaceContext context, IIdentityService identityService)
    : IRequestHandler<GetFolderContentsQuery, FolderContentsResponse>
{
    public async Task<FolderContentsResponse> Handle(GetFolderContentsQuery request, CancellationToken cancellationToken)
    {
        await db.EnsureFolderExistsAsync(request.ProjectId, request.FolderId, cancellationToken);

        var folders = await db.Folders.AsNoTracking()
            .Where(f => f.ProjectId == request.ProjectId)
            .OrderBy(f => f.Name)
            .Select(f => new FolderResponse(f.Id, f.Name, f.ParentFolderId))
            .ToListAsync(cancellationToken);

        var files = await db.ProjectFiles.AsNoTracking()
            .Where(f => f.ProjectId == request.ProjectId && f.FolderId == request.FolderId)
            .OrderBy(f => f.Name)
            .ToListAsync(cancellationToken);

        var users = await identityService.GetUsersByIdsAsync(
            files.Select(f => f.UploadedByUserId).OfType<Guid>(), cancellationToken);

        return new FolderContentsResponse(
            folders,
            files.Select(f => new FileResponse(
                f.Id, f.Name, f.FolderId, f.ContentType, f.Size, f.UploadedByUserId,
                f.UploadedByUserId is { } id && users.TryGetValue(id, out var u) ? u.DisplayName : "Unknown",
                f.CreatedAt)).ToList(),
            await db.GetUsedBytesAsync(context.Membership.WorkspaceId, cancellationToken),
            FilePolicy.MaxWorkspaceBytes);
    }
}

/// Creates a folder, or renames and moves it when an id is given.
public record SaveFolderCommand(Guid ProjectId, Guid? FolderId, string Name, Guid? ParentFolderId)
    : IRequest<FolderResponse>, IRequireProjectMember;

public class SaveFolderCommandValidator : AbstractValidator<SaveFolderCommand>
{
    public SaveFolderCommandValidator() => RuleFor(x => x.Name)
        .NotEmpty().MaximumLength(100)
        .Must(n => n is null || !n.Any(c => char.IsControl(c) || c is '/' or '\\'))
        .WithMessage("The name cannot contain slashes.");
}

public class SaveFolderCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<SaveFolderCommand, FolderResponse>
{
    private const int MaxFolders = 200;

    public async Task<FolderResponse> Handle(SaveFolderCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        await db.GetWritableProjectAsync(request.ProjectId, cancellationToken);

        // Locked: two moves that are fine alone could otherwise form a loop together.
        return await db.WithLockAsync(request.ProjectId, async () =>
        {
            var folders = await db.Folders
                .Where(f => f.ProjectId == request.ProjectId)
                .ToDictionaryAsync(f => f.Id, cancellationToken);

            var folder = request.FolderId is { } id
                ? folders.GetValueOrDefault(id) ?? throw new NotFoundException("Folder not found.")
                : null;

            var depth = 1;
            for (var parentId = request.ParentFolderId; parentId is not null; depth++)
            {
                if (parentId == request.FolderId)
                    throw new ConflictException("A folder cannot be moved into itself.");
                parentId = (folders.GetValueOrDefault(parentId.Value)
                    ?? throw new NotFoundException("Parent folder not found.")).ParentFolderId;
            }

            if (depth - 1 + (folder is null ? 1 : Height(folder, folders.Values)) > Folder.MaxDepth)
                throw new ConflictException($"Folders can be at most {Folder.MaxDepth} levels deep.");

            var name = request.Name.Trim();
            if (folders.Values.Any(f => f.Id != request.FolderId && f.ParentFolderId == request.ParentFolderId
                                        && f.Name.Equals(name, StringComparison.OrdinalIgnoreCase)))
                throw new ConflictException("A folder with this name already exists here.");

            if (folder is null)
            {
                if (folders.Count >= MaxFolders)
                    throw new ConflictException($"A project can have at most {MaxFolders} folders.");
                folder = Folder.Create(request.ProjectId, request.ParentFolderId, name, me);
                db.Folders.Add(folder);
            }
            else
            {
                folder.Update(name, request.ParentFolderId);
            }

            await db.SaveChangesAsync(cancellationToken);
            return new FolderResponse(folder.Id, folder.Name, folder.ParentFolderId);
        }, cancellationToken);
    }

    private static int Height(Folder folder, IEnumerable<Folder> all) =>
        1 + all.Where(f => f.ParentFolderId == folder.Id).Select(f => Height(f, all)).DefaultIfEmpty(0).Max();
}

public record DeleteFolderCommand(Guid ProjectId, Guid FolderId) : IRequest, IRequireProjectMember;

public class DeleteFolderCommandHandler(IApplicationDbContext db, IWorkspaceContext context)
    : IRequestHandler<DeleteFolderCommand>
{
    public async Task Handle(DeleteFolderCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableProjectAsync(request.ProjectId, cancellationToken);

        var folder = await db.Folders.FirstOrDefaultAsync(
                f => f.Id == request.FolderId && f.ProjectId == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("Folder not found.");

        // Deleting a folder deletes everything inside, including other people's files.
        if (context.Membership.Role != WorkspaceRole.Owner)
        {
            var hasContent =
                await db.ProjectFiles.AnyAsync(f => f.FolderId == folder.Id, cancellationToken)
                || await db.Folders.AnyAsync(f => f.ParentFolderId == folder.Id, cancellationToken);
            if (hasContent)
                throw new ForbiddenException("Only the workspace owner can delete a folder that is not empty.");
        }

        db.Folders.Remove(folder);
        await db.SaveChangesAsync(cancellationToken);
    }
}
