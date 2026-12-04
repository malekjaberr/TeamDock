using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Projects.CreateProject;

namespace TeamDock.Application.Features.Projects.GetProject;

public record GetProjectQuery(Guid ProjectId)
    : IRequest<ProjectResponse>, IRequireProjectMember;