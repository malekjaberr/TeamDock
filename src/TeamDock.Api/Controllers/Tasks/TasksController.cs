using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Application.Features.Tasks.GetTask;

namespace TeamDock.Api.Controllers.Tasks;

[ApiController]
[Authorize]
[Route("api/tasks")]
public class TasksController : ControllerBase
{
    private readonly ISender _sender;

    public TasksController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("{taskId:guid}")]
    [ProducesResponseType(typeof(TaskResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(Guid taskId, CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new GetTaskQuery(taskId), cancellationToken);
        return Ok(response);
    }
}