using TeamDock.Domain.Projects;

namespace TeamDock.Api.Controllers.Projects;

public record CreateProjectRequest(
    string Name,
    string? Description,
    ProjectStatus Status,
    DateTime? Deadline);