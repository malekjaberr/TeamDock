using TeamDock.Domain.Projects;

namespace TeamDock.Api.Controllers.Projects;

public record UpdateProjectRequest(
    string Name,
    string? Description,
    ProjectStatus Status,
    DateTime? Deadline);