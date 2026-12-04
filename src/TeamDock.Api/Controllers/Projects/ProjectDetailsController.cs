using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Projects.CreateProject;
using TeamDock.Application.Features.Projects.GetProject;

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
}