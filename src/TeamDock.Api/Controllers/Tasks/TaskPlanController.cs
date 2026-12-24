using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Plans;

namespace TeamDock.Api.Controllers.Tasks;

public record AddPlanStepRequest(string Title, Guid? ParentStepId);

public record RenamePlanStepRequest(string Title);

public record SetPlanStepDoneRequest(bool IsDone);

public record MovePlanStepRequest(bool Up);

/// Every change returns the whole plan, because one step can unlock or lock others.
[ApiController]
[Authorize]
[Route("api/tasks/{taskId:guid}/plan")]
[ProducesResponseType(typeof(PlanResponse), StatusCodes.Status200OK)]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
public class TaskPlanController(ISender sender) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(Guid taskId, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetPlanQuery(taskId), cancellationToken));

    [HttpPost("steps")]
    public async Task<IActionResult> Add(
        Guid taskId, AddPlanStepRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new AddPlanStepCommand(taskId, request.ParentStepId, request.Title), cancellationToken));

    [HttpPut("steps/{stepId:guid}")]
    public async Task<IActionResult> Rename(
        Guid taskId, Guid stepId, RenamePlanStepRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new RenamePlanStepCommand(taskId, stepId, request.Title), cancellationToken));

    [HttpPut("steps/{stepId:guid}/done")]
    public async Task<IActionResult> SetDone(
        Guid taskId, Guid stepId, SetPlanStepDoneRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new SetPlanStepDoneCommand(taskId, stepId, request.IsDone), cancellationToken));

    [HttpPost("steps/{stepId:guid}/move")]
    public async Task<IActionResult> Move(
        Guid taskId, Guid stepId, MovePlanStepRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new MovePlanStepCommand(taskId, stepId, request.Up), cancellationToken));

    [HttpDelete("steps/{stepId:guid}")]
    public async Task<IActionResult> Delete(Guid taskId, Guid stepId, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new DeletePlanStepCommand(taskId, stepId), cancellationToken));
}
