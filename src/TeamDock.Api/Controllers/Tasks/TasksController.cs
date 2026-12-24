using TeamDock.Application.Features.Labels;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Tasks.AssignTask;
using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Application.Features.Tasks.DeleteTask;
using TeamDock.Application.Features.Tasks.GetTask;
using TeamDock.Application.Features.Tasks.UpdateTask;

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


    [HttpPut("{taskId:guid}")]
    [ProducesResponseType(typeof(TaskResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(
    Guid taskId,
    UpdateTaskRequest request,
    CancellationToken cancellationToken)
    {
        var command = new UpdateTaskCommand(
            taskId, request.Title, request.Description ?? string.Empty,
            request.Status, request.Priority, request.DueDate, ClearDueDate: request.DueDate is null);

        var response = await _sender.Send(command, cancellationToken);
        return Ok(response);
    }

    [HttpPut("{taskId:guid}/assignee")]
    [ProducesResponseType(typeof(TaskResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Assign(
    Guid taskId,
    AssignTaskRequest request,
    CancellationToken cancellationToken)
    {
        var response = await _sender.Send(
            new AssignTaskCommand(taskId, request.AssigneeUserId), cancellationToken);
        return Ok(response);
    }
    [HttpDelete("{taskId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid taskId, CancellationToken cancellationToken)
    {
        await _sender.Send(new DeleteTaskCommand(taskId), cancellationToken);
        return NoContent();
    }

    /// Replaces the labels of the task.
    [HttpPut("{taskId:guid}/labels")]
    [ProducesResponseType(typeof(TaskResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> SetLabels(
        Guid taskId, SetTaskLabelsRequest request, CancellationToken cancellationToken) =>
        Ok(await _sender.Send(new SetTaskLabelsCommand(taskId, request.LabelIds), cancellationToken));

    /// Changes only the fields that are sent.
    [HttpPatch("{taskId:guid}")]
    [ProducesResponseType(typeof(TaskResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Patch(
        Guid taskId, PatchTaskRequest request, CancellationToken cancellationToken) =>
        Ok(await _sender.Send(new UpdateTaskCommand(
            taskId, request.Title, request.Description, request.Status, request.Priority,
            request.DueDate, request.ClearDueDate), cancellationToken));
}
