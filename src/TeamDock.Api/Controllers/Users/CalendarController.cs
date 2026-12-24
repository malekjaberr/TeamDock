using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Calendar;
using TeamDock.Application.Features.Search;

namespace TeamDock.Api.Controllers.Users;

[ApiController]
[Authorize]
[Route("api")]
public class CalendarController(ISender sender) : ControllerBase
{
    /// Task due dates and project deadlines in [from, to), at most 62 days.
    [HttpGet("calendar")]
    [ProducesResponseType(typeof(IReadOnlyList<CalendarItemResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCalendar(
        [FromQuery] DateTime from,
        [FromQuery] DateTime to,
        [FromQuery] Guid? workspaceId,
        [FromQuery] bool onlyMine = false,
        CancellationToken cancellationToken = default) =>
        Ok(await sender.Send(new GetCalendarQuery(from, to, workspaceId, onlyMine), cancellationToken));

    /// Searches everything the caller can see.
    [HttpGet("search")]
    [ProducesResponseType(typeof(SearchResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Search([FromQuery] string? q, CancellationToken cancellationToken) =>
        Ok(await sender.Send(new SearchQuery(q ?? string.Empty), cancellationToken));
}
