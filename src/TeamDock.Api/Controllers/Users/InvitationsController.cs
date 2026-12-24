using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Invitations;

namespace TeamDock.Api.Controllers.Users;

public record InvitationTokenRequest(string? Token);

public record RespondToInvitationRequest(bool Accept, string? Token);

/// The caller's own invitations.
[ApiController]
[Authorize]
[Route("api/invitations")]
public class InvitationsController(ISender sender) : ControllerBase
{
    // POST although it only reads: the token must not end up in URLs and access logs.
    [HttpPost("search")]
    [ProducesResponseType(typeof(IReadOnlyList<MyInvitationResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMine(InvitationTokenRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetMyInvitationsQuery(request.Token), cancellationToken));

    [HttpPost("{invitationId:guid}/respond")]
    [ProducesResponseType(typeof(RespondToInvitationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Respond(
        Guid invitationId, RespondToInvitationRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(
            new RespondToInvitationCommand(invitationId, request.Accept, request.Token), cancellationToken));
}
