using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TeamDock.Api.Extensions;
using TeamDock.Application.Features.Files;

namespace TeamDock.Api.Controllers.Projects;

public record SaveFolderRequest(string Name, Guid? ParentFolderId);

public record UpdateFileRequest(string Name, Guid? FolderId);

[ApiController]
[Authorize]
[Route("api/projects/{projectId:guid}")]
public class ProjectFilesController(ISender sender) : ControllerBase
{
    // The file itself plus the multipart envelope around it.
    private const long MaxRequestBytes = FilePolicy.MaxFileBytes + 64 * 1024;

    [HttpGet("files")]
    [ProducesResponseType(typeof(FolderContentsResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetContents(
        Guid projectId, [FromQuery] Guid? folderId, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetFolderContentsQuery(projectId, folderId), cancellationToken));

    [HttpPost("files")]
    [EnableRateLimiting(RateLimitingExtensions.UploadPolicy)]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    [ProducesResponseType(typeof(FileResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Upload(
        Guid projectId, IFormFile file, [FromForm] Guid? folderId, CancellationToken cancellationToken)
    {
        var content = new byte[file.Length];
        await using (var stream = file.OpenReadStream())
            await stream.ReadExactlyAsync(content, cancellationToken);

        return StatusCode(StatusCodes.Status201Created, await sender.Send(
            new UploadFileCommand(projectId, folderId, file.FileName, content), cancellationToken));
    }

    [HttpGet("files/{fileId:guid}/content")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Download(Guid projectId, Guid fileId, CancellationToken cancellationToken)
    {
        var file = await sender.Send(new DownloadFileQuery(projectId, fileId), cancellationToken);

        // Passing a name makes it an attachment, so a browser saves the file and never renders it here.
        Response.Headers.XContentTypeOptions = "nosniff";
        Response.Headers.ContentSecurityPolicy = "default-src 'none'; sandbox";
        Response.Headers.CacheControl = "private, no-store";
        return File(file.Content, file.ContentType, file.Name);
    }

    [HttpPut("files/{fileId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateFile(
        Guid projectId, Guid fileId, UpdateFileRequest request, CancellationToken cancellationToken)
    {
        await sender.Send(new UpdateFileCommand(projectId, fileId, request.Name, request.FolderId), cancellationToken);
        return NoContent();
    }

    [HttpDelete("files/{fileId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteFile(Guid projectId, Guid fileId, CancellationToken cancellationToken)
    {
        await sender.Send(new DeleteFileCommand(projectId, fileId), cancellationToken);
        return NoContent();
    }

    [HttpPost("folders")]
    [ProducesResponseType(typeof(FolderResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateFolder(
        Guid projectId, SaveFolderRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await sender.Send(
            new SaveFolderCommand(projectId, null, request.Name, request.ParentFolderId), cancellationToken));

    [HttpPut("folders/{folderId:guid}")]
    [ProducesResponseType(typeof(FolderResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateFolder(
        Guid projectId, Guid folderId, SaveFolderRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(
            new SaveFolderCommand(projectId, folderId, request.Name, request.ParentFolderId), cancellationToken));

    [HttpDelete("folders/{folderId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteFolder(Guid projectId, Guid folderId, CancellationToken cancellationToken)
    {
        await sender.Send(new DeleteFolderCommand(projectId, folderId), cancellationToken);
        return NoContent();
    }
}
