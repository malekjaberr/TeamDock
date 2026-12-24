using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Auditing;
using TeamDock.Application.Features.Workspaces;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Workspaces.ArchiveWorkspace;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;
using TeamDock.Application.Features.Workspaces.GetMyWorkspaces;
using TeamDock.Application.Features.Workspaces.GetWorkspace;
using TeamDock.Application.Features.Workspaces.UpdateWorkspace;

namespace TeamDock.Api.Controllers.Workspaces;

[ApiController]
[Authorize]
[Route("api/workspaces")]
public class WorkspacesController : ControllerBase
{
    private readonly ISender _sender;

    public WorkspacesController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPost]
    [ProducesResponseType(typeof(WorkspaceResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Create(
     CreateWorkspaceCommand command,
     CancellationToken cancellationToken)
    {
        var response = await _sender.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { workspaceId = response.Id }, response);
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<WorkspaceResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMine(CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new GetMyWorkspacesQuery(), cancellationToken);
        return Ok(response);
    }

    [HttpGet("{workspaceId:guid}")]
    [ProducesResponseType(typeof(WorkspaceResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
    Guid workspaceId,
    CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new GetWorkspaceQuery(workspaceId), cancellationToken);
        return Ok(response);
    }
    [HttpPut("{workspaceId:guid}")]
    [ProducesResponseType(typeof(WorkspaceResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(
    Guid workspaceId,
    UpdateWorkspaceRequest request,
    CancellationToken cancellationToken)
    {
        var command = new UpdateWorkspaceCommand(workspaceId, request.Name, request.Description);
        var response = await _sender.Send(command, cancellationToken);
        return Ok(response);
    }

    [HttpPost("{workspaceId:guid}/archive")]
    [ProducesResponseType(typeof(WorkspaceResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Archive(
    Guid workspaceId,
    CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new ArchiveWorkspaceCommand(workspaceId), cancellationToken);
        return Ok(response);
    }

    [HttpPost("{workspaceId:guid}/unarchive")]
    [ProducesResponseType(typeof(WorkspaceResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Unarchive(Guid workspaceId, CancellationToken cancellationToken) =>
        Ok(await _sender.Send(new UnarchiveWorkspaceCommand(workspaceId), cancellationToken));

    /// Makes another member the owner. The caller stays as a member and may then leave.
    [HttpPost("{workspaceId:guid}/transfer-ownership")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> TransferOwnership(
        Guid workspaceId, TransferOwnershipRequest request, CancellationToken cancellationToken)
    {
        await _sender.Send(new TransferOwnershipCommand(workspaceId, request.NewOwnerUserId), cancellationToken);
        return NoContent();
    }

    [HttpPost("{workspaceId:guid}/leave")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Leave(Guid workspaceId, CancellationToken cancellationToken)
    {
        await _sender.Send(new LeaveWorkspaceCommand(workspaceId), cancellationToken);
        return NoContent();
    }

    /// Owner only: who changed what, with old and new values.
    [HttpGet("{workspaceId:guid}/audit-log")]
    [ProducesResponseType(typeof(PagedResult<AuditEntryResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAuditLog(
        Guid workspaceId,
        [FromQuery] string? entityType,
        [FromQuery] Guid? actorUserId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default) =>
        Ok(await _sender.Send(
            new GetAuditLogQuery(workspaceId, entityType, actorUserId, page, pageSize), cancellationToken));
}
