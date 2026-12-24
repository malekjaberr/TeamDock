using TeamDock.Application.Features.Workspaces;
using TeamDock.Application.Features.Identity;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TeamDock.Api.Extensions;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Tasks.GetMyTasks;
using TeamDock.Application.Features.Users.ChangePassword;
using TeamDock.Application.Features.Users.GetProfile;
using TeamDock.Application.Features.Users.UpdateProfile;
using TeamDock.Domain.Tasks;

namespace TeamDock.Api.Controllers.Users;

[ApiController]
[Authorize]
[Route("api/users")]
public class UsersController : ControllerBase
{
    private readonly ISender _sender;

    public UsersController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("me")]
    [ProducesResponseType(typeof(ProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMe(CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new GetProfileQuery(), cancellationToken);
        return Ok(response);
    }

    [HttpPut("me")]
    [ProducesResponseType(typeof(ProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> UpdateMe(
    UpdateProfileCommand command,
    CancellationToken cancellationToken)
    {
        var response = await _sender.Send(command, cancellationToken);
        return Ok(response);
    }


    [HttpGet("me/tasks")]
    [ProducesResponseType(typeof(PagedResult<MyTaskResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMyTasks(
    [FromQuery] TaskItemStatus? status,
    [FromQuery] TaskItemPriority? priority,
    [FromQuery] Guid? workspaceId,
    [FromQuery] string? search,
    [FromQuery] MyTasksDue? due,
    [FromQuery] bool includeCompleted = false,
    [FromQuery] bool includeArchived = false,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 20,
    CancellationToken cancellationToken = default)
    {
        var response = await _sender.Send(
            new GetMyTasksQuery(
                status, priority, workspaceId, search, due,
                includeCompleted, includeArchived, page, pageSize),
            cancellationToken);

        return Ok(response);
    }

    [HttpPost("me/password")]
    [EnableRateLimiting(RateLimitingExtensions.AuthPolicy)]
    [ProducesResponseType(typeof(ChangePasswordResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ChangePassword(
    ChangePasswordRequest request,
    CancellationToken cancellationToken)
    {
        var response = await _sender.Send(
            new ChangePasswordCommand(request.CurrentPassword, request.NewPassword),
            cancellationToken);

        return Ok(response);
    }

    [HttpPost("me/email-confirmation")]
    [EnableRateLimiting(RateLimitingExtensions.EmailPolicy)]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    public async Task<IActionResult> SendEmailConfirmation(CancellationToken cancellationToken)
    {
        await _sender.Send(new SendEmailConfirmationCommand(), cancellationToken);
        return Accepted();
    }

    [HttpGet("me/dashboard")]
    [ProducesResponseType(typeof(DashboardResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDashboard(CancellationToken cancellationToken) =>
        Ok(await _sender.Send(new GetDashboardQuery(), cancellationToken));
}
