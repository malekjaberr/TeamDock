using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Projects.CreateProject;
using TeamDock.Domain.Projects;

namespace TeamDock.Application.Features.Projects.UpdateProject;

public record UpdateProjectCommand(
    Guid ProjectId,
    string Name,
    string? Description,
    ProjectStatus Status,
    DateTime? Deadline)
    : IRequest<ProjectResponse>, IRequireProjectMember;