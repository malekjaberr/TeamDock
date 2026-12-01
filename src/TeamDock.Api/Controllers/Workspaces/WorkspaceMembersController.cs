using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Memberships.GetWorkspaceMembers;

namespace TeamDock.Api.Controllers.Workspaces;

[ApiController]
[Authorize]
[Route("api/workspaces/{workspaceId:guid}/members")]
public class WorkspaceMembersController : ControllerBase
{
    private readonly ISender _sender;

    public WorkspaceMembersController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<MemberResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMembers(
        Guid workspaceId,
        CancellationToken cancellationToken)
    {
        var response = await _sender.Send(
            new GetWorkspaceMembersQuery(workspaceId), cancellationToken);
        return Ok(response);
    }
}