using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Checklists;

namespace TeamDock.Api.Controllers.Tasks;

public record AddChecklistItemRequest(string Text);

public record UpdateChecklistItemRequest(string Text, bool IsDone);

[ApiController]
[Authorize]
[Route("api/tasks/{taskId:guid}/checklist")]
public class TaskChecklistController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ChecklistItemResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(Guid taskId, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetChecklistQuery(taskId), cancellationToken));

    [HttpPost]
    [ProducesResponseType(typeof(ChecklistItemResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(
        Guid taskId, AddChecklistItemRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created,
            await sender.Send(new AddChecklistItemCommand(taskId, request.Text), cancellationToken));

    [HttpPut("{itemId:guid}")]
    [ProducesResponseType(typeof(ChecklistItemResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Update(
        Guid taskId, Guid itemId, UpdateChecklistItemRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(
            new UpdateChecklistItemCommand(taskId, itemId, request.Text, request.IsDone), cancellationToken));

    [HttpDelete("{itemId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid taskId, Guid itemId, CancellationToken cancellationToken)
    {
        await sender.Send(new DeleteChecklistItemCommand(taskId, itemId), cancellationToken);
        return NoContent();
    }
}
