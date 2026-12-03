using MediatR;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Projects.CreateProject;
using TeamDock.Domain.Projects;

namespace TeamDock.Application.Features.Projects.GetProjects;

public record GetProjectsQuery(
    Guid WorkspaceId,
    ProjectStatus? Status,
    string? Search,
    bool IncludeArchived,
    int Page,
    int PageSize)
    : IRequest<PagedResult<ProjectResponse>>, IRequireWorkspaceMember;