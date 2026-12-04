using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Features.Projects.CreateProject;
using TeamDock.Application.Features.Projects.GetProjects;
using TeamDock.Domain.Projects;

namespace TeamDock.Api.Controllers.Projects;

[ApiController]
[Authorize]
[Route("api/workspaces/{workspaceId:guid}/projects")]
public class ProjectsController : ControllerBase
{
    private readonly ISender _sender;

    public ProjectsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPost]
    [ProducesResponseType(typeof(ProjectResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(
        Guid workspaceId,
        CreateProjectRequest request,
        CancellationToken cancellationToken)
    {
        var command = new CreateProjectCommand(
            workspaceId, request.Name, request.Description, request.Status, request.Deadline);

        var response = await _sender.Send(command, cancellationToken);
        return CreatedAtAction(nameof(ProjectDetailsController.GetById),
                               "ProjectDetails",
                                new { workspaceId, projectId = response.Id },
                                response);
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<ProjectResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAll(
    Guid workspaceId,
    [FromQuery] ProjectStatus? status,
    [FromQuery] string? search,
    [FromQuery] bool includeArchived = false,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 20,
    CancellationToken cancellationToken = default)
    {
        var query = new GetProjectsQuery(
            workspaceId, status, search, includeArchived, page, pageSize);

        var response = await _sender.Send(query, cancellationToken);
        return Ok(response);
    }
}