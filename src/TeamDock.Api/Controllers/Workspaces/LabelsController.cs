using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Labels;
using TeamDock.Domain.Labels;

namespace TeamDock.Api.Controllers.Workspaces;

public record SaveLabelRequest(string Name, LabelColor Color);

[ApiController]
[Authorize]
[Route("api/workspaces/{workspaceId:guid}/labels")]
public class LabelsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<LabelResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(Guid workspaceId, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new GetLabelsQuery(workspaceId), cancellationToken));

    [HttpPost]
    [ProducesResponseType(typeof(LabelResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create(
        Guid workspaceId, SaveLabelRequest request, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await sender.Send(
            new SaveLabelCommand(workspaceId, null, request.Name, request.Color), cancellationToken));

    [HttpPut("{labelId:guid}")]
    [ProducesResponseType(typeof(LabelResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Update(
        Guid workspaceId, Guid labelId, SaveLabelRequest request, CancellationToken cancellationToken) =>
        Ok(await sender.Send(
            new SaveLabelCommand(workspaceId, labelId, request.Name, request.Color), cancellationToken));

    [HttpDelete("{labelId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid workspaceId, Guid labelId, CancellationToken cancellationToken)
    {
        await sender.Send(new DeleteLabelCommand(workspaceId, labelId), cancellationToken);
        return NoContent();
    }
}
