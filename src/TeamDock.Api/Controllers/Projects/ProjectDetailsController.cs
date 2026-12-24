using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Comments;
using TeamDock.Application.Features.Plans;
using TeamDock.Application.Features.Projects.UnarchiveProject;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Projects.ArchiveProject;
using TeamDock.Application.Features.Projects.CreateProject;
using TeamDock.Application.Features.Projects.GetProject;
using TeamDock.Application.Features.Projects.GetProjectSummary;
using TeamDock.Application.Features.Projects.UpdateProject;

namespace TeamDock.Api.Controllers.Projects;

[ApiController]
[Authorize]
[Route("api/projects")]
public class ProjectDetailsController : ControllerBase
{
    private readonly ISender _sender;

    public ProjectDetailsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("{projectId:guid}")]
    [ProducesResponseType(typeof(ProjectResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(Guid projectId, CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new GetProjectQuery(projectId), cancellationToken);
        return Ok(response);
    }

    [HttpPut("{projectId:guid}")]
    [ProducesResponseType(typeof(ProjectResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(
    Guid projectId,
    UpdateProjectRequest request,
    CancellationToken cancellationToken)
    {
        var command = new UpdateProjectCommand(
            projectId, request.Name, request.Description, request.Status, request.Deadline);

        var response = await _sender.Send(command, cancellationToken);
        return Ok(response);
    }

    [HttpPost("{projectId:guid}/archive")]
    [ProducesResponseType(typeof(ProjectResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Archive(Guid projectId, CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new ArchiveProjectCommand(projectId), cancellationToken);
        return Ok(response);
    }

    [HttpGet("{projectId:guid}/summary")]
    [ProducesResponseType(typeof(ProjectSummaryResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetSummary(Guid projectId, CancellationToken cancellationToken)
    {
        var response = await _sender.Send(new GetProjectSummaryQuery(projectId), cancellationToken);
        return Ok(response);
    }

    [HttpPost("{projectId:guid}/unarchive")]
    [ProducesResponseType(typeof(ProjectResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Unarchive(Guid projectId, CancellationToken cancellationToken) =>
        Ok(await _sender.Send(new UnarchiveProjectCommand(projectId), cancellationToken));

    /// All plans of the project side by side.
    [HttpGet("{projectId:guid}/roadmap")]
    [ProducesResponseType(typeof(IReadOnlyList<RoadmapTaskResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRoadmap(Guid projectId, CancellationToken cancellationToken) =>
        Ok(await _sender.Send(new GetProjectRoadmapQuery(projectId), cancellationToken));

    [HttpGet("{projectId:guid}/comments")]
    [ProducesResponseType(typeof(PagedResult<ProjectCommentResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetComments(
        Guid projectId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken cancellationToken = default) =>
        Ok(await _sender.Send(new GetProjectCommentsQuery(projectId, page, pageSize), cancellationToken));
}
