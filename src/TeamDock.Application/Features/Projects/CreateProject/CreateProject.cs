using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Domain.Projects;

namespace TeamDock.Application.Features.Projects.CreateProject;

public record CreateProjectCommand(
    Guid WorkspaceId,
    string Name,
    string? Description,
    ProjectStatus Status,
    DateTime? Deadline)
    : IRequest<ProjectResponse>, IRequireWorkspaceMember;

public record ProjectResponse(
    Guid Id,
    Guid WorkspaceId,
    string Name,
    string? Description,
    string Status,
    DateTime? Deadline,
    DateTime CreatedAt,
    bool IsArchived,
    // Filled in lists only.
    int TotalTasks = 0,
    int DoneTasks = 0);