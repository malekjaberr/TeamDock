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
}