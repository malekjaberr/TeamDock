using TeamDock.Domain.Files;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Files;

public record UploadFileCommand(Guid ProjectId, Guid? FolderId, string FileName, byte[] Content)
    : IRequest<FileResponse>, IRequireProjectMember;

public class UploadFileCommandValidator : AbstractValidator<UploadFileCommand>
{
    public UploadFileCommandValidator()
    {
        RuleFor(x => x.Content.Length)
            .GreaterThan(0).WithMessage("The file is empty.")
            .LessThanOrEqualTo(FilePolicy.MaxFileBytes)
            .WithMessage($"A file can be at most {FilePolicy.MaxFileBytes / 1024 / 1024} MB.")
            .WithName("File").OverridePropertyName("File");
    }
}

public class UploadFileCommandHandler(
    IApplicationDbContext db, IFileStorage storage, ICurrentUser currentUser, IIdentityService identityService)
    : IRequestHandler<UploadFileCommand, FileResponse>
{
    public async Task<FileResponse> Handle(UploadFileCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var project = await db.GetWritableProjectAsync(request.ProjectId, cancellationToken);
        await db.EnsureFolderExistsAsync(project.Id, request.FolderId, cancellationToken);

        var name = FilePolicy.CleanName(request.FileName);
        var contentType = FilePolicy.RequireContentType(name, request.Content);

        // Locked per workspace, so parallel uploads cannot exceed the quota together.
        var file = await db.WithLockAsync(project.WorkspaceId, async () =>
        {
            var used = await db.GetUsedBytesAsync(project.WorkspaceId, cancellationToken);
            if (used + request.Content.Length > FilePolicy.MaxWorkspaceBytes)
                throw new ConflictException("The workspace has no storage left. Delete some files first.");

            var created = ProjectFile.Create(
                project.Id, request.FolderId, name, contentType, request.Content.Length, me);
            db.ProjectFiles.Add(created);
            await storage.SaveAsync(created.Id, request.Content, cancellationToken);
            await db.SaveChangesAsync(cancellationToken);
            return created;
        }, cancellationToken);

        var uploader = await identityService.GetProfileAsync(me, cancellationToken);
        return new FileResponse(
            file.Id, file.Name, file.FolderId, file.ContentType, file.Size, me,
            uploader?.DisplayName ?? "Unknown", file.CreatedAt);
    }
}

public record DownloadFileQuery(Guid ProjectId, Guid FileId) : IRequest<FileDownload>, IRequireProjectMember;

public record FileDownload(string Name, string ContentType, byte[] Content);

public class DownloadFileQueryHandler(IApplicationDbContext db, IFileStorage storage)
    : IRequestHandler<DownloadFileQuery, FileDownload>
{
    public async Task<FileDownload> Handle(DownloadFileQuery request, CancellationToken cancellationToken)
    {
        var file = await db.ProjectFiles.AsNoTracking().FirstOrDefaultAsync(
                f => f.Id == request.FileId && f.ProjectId == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("File not found.");
        var content = await storage.ReadAsync(file.Id, cancellationToken)
            ?? throw new NotFoundException("File not found.");
        return new FileDownload(file.Name, file.ContentType, content);
    }
}

public record UpdateFileCommand(Guid ProjectId, Guid FileId, string Name, Guid? FolderId) : IRequest, IRequireProjectMember;

public class UpdateFileCommandValidator : AbstractValidator<UpdateFileCommand>
{
    public UpdateFileCommandValidator() => RuleFor(x => x.Name).NotEmpty().MaximumLength(FilePolicy.MaxNameLength);
}

public class UpdateFileCommandHandler(IApplicationDbContext db) : IRequestHandler<UpdateFileCommand>
{
    public async Task Handle(UpdateFileCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableProjectAsync(request.ProjectId, cancellationToken);
        await db.EnsureFolderExistsAsync(request.ProjectId, request.FolderId, cancellationToken);

        var file = await db.ProjectFiles.FirstOrDefaultAsync(
                f => f.Id == request.FileId && f.ProjectId == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("File not found.");

        // The extension was checked against the content on upload, so it cannot change later.
        var name = FilePolicy.CleanName(request.Name);
        if (!Path.GetExtension(name).Equals(Path.GetExtension(file.Name), StringComparison.OrdinalIgnoreCase))
            throw new BadRequestException("The file extension cannot be changed.");

        file.Update(name, request.FolderId);
        await db.SaveChangesAsync(cancellationToken);
    }
}

public record DeleteFileCommand(Guid ProjectId, Guid FileId) : IRequest, IRequireProjectMember;

public class DeleteFileCommandHandler(IApplicationDbContext db, ICurrentUser currentUser, IWorkspaceContext context)
    : IRequestHandler<DeleteFileCommand>
{
    public async Task Handle(DeleteFileCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableProjectAsync(request.ProjectId, cancellationToken);

        var file = await db.ProjectFiles.FirstOrDefaultAsync(
                f => f.Id == request.FileId && f.ProjectId == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("File not found.");

        if (!file.CanBeDeletedBy(currentUser.RequireUserId(), context.Membership.Role == WorkspaceRole.Owner))
            throw new ForbiddenException("Only the person who uploaded the file or the workspace owner can delete it.");

        db.ProjectFiles.Remove(file);
        await db.SaveChangesAsync(cancellationToken);
    }
}
