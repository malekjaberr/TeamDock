using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TeamDock.Api.Extensions;
using TeamDock.Application.Features.Invitations;

namespace TeamDock.Api.Controllers.Workspaces;

public record InviteMemberRequest(string? Email, Guid? UserId);

[ApiController]
[Authorize]
[Route("api/workspaces/{workspaceId:guid}/invitations")]
public class WorkspaceInvitationsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<InvitationResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(Guid workspaceId, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetWorkspaceInvitationsQuery(workspaceId), cancellationToken));

    [HttpPost]
    [EnableRateLimiting(RateLimitingExtensions.EmailPolicy)]
    [ProducesResponseType(typeof(InvitationResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Invite(
        Guid workspaceId, InviteMemberRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await sender.Send(
            new InviteMemberCommand(workspaceId, request.Email, request.UserId), cancellationToken));

    [HttpDelete("{invitationId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Revoke(
        Guid workspaceId, Guid invitationId, CancellationToken cancellationToken)
    {
        await sender.Send(new RevokeInvitationCommand(workspaceId, invitationId), cancellationToken);
        return NoContent();
    }
}
