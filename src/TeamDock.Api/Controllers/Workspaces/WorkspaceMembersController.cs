using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Memberships.AddWorkspaceMember;
using TeamDock.Application.Features.Memberships.GetMemberCandidates;
using TeamDock.Application.Features.Memberships.GetWorkspaceMembers;
using TeamDock.Application.Features.Memberships.RemoveWorkspaceMember;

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


    [HttpPost]
    [ProducesResponseType(typeof(MemberResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddMember(
    Guid workspaceId,
    AddWorkspaceMemberRequest request,
    CancellationToken cancellationToken)
    {
        var response = await _sender.Send(
             new AddWorkspaceMemberCommand(workspaceId, request.Email, request.UserId), cancellationToken);
        return StatusCode(StatusCodes.Status201Created, response);
    }


    [HttpDelete("{targetUserId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RemoveMember(
    Guid workspaceId,
    Guid targetUserId,
    CancellationToken cancellationToken)
    {
        await _sender.Send(
            new RemoveWorkspaceMemberCommand(workspaceId, targetUserId), cancellationToken);
        return NoContent();
    }


    [HttpGet("~/api/workspaces/{workspaceId:guid}/member-candidates")]
    [ProducesResponseType(typeof(IReadOnlyList<MemberCandidateResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> GetCandidates(
    Guid workspaceId,
    [FromQuery] string? search,
    CancellationToken cancellationToken)
    {
        var response = await _sender.Send(
            new GetMemberCandidatesQuery(workspaceId, search), cancellationToken);
        return Ok(response);
    }

}