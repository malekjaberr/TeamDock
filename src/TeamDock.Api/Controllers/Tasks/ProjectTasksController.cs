using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Application.Features.Tasks.GetTasks;
using TeamDock.Domain.Tasks;

namespace TeamDock.Api.Controllers.Tasks;

[ApiController]
[Authorize]
[Route("api/projects/{projectId:guid}/tasks")]
public class ProjectTasksController : ControllerBase
{
    private readonly ISender _sender;

    public ProjectTasksController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPost]
    [ProducesResponseType(typeof(TaskResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(
        Guid projectId,
        CreateTaskRequest request,
        CancellationToken cancellationToken)
    {
        var command = new CreateTaskCommand(
            projectId, request.Title, request.Description,
            request.Priority, request.AssigneeUserId, request.DueDate);

        var response = await _sender.Send(command, cancellationToken);
        return CreatedAtAction(
    nameof(TasksController.GetById),
    "Tasks",
    new { taskId = response.Id },
    response);
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<TaskResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAll(
    Guid projectId,
    [FromQuery] TaskItemStatus? status,
    [FromQuery] TaskItemPriority? priority,
    [FromQuery] Guid? assigneeUserId,
    [FromQuery] Guid? labelId,
    [FromQuery] string? search,
    [FromQuery] TaskSortBy sortBy = TaskSortBy.CreatedAt,
    [FromQuery] bool descending = true,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 20,
    CancellationToken cancellationToken = default)
    {
        var query = new GetTasksQuery(
            projectId, status, priority, assigneeUserId, labelId, search,
            sortBy, descending, page, pageSize);

        var response = await _sender.Send(query, cancellationToken);
        return Ok(response);
    }
}