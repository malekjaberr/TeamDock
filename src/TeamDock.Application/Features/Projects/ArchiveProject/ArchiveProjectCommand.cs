using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Projects.CreateProject;

namespace TeamDock.Application.Features.Projects.ArchiveProject;

public record ArchiveProjectCommand(Guid ProjectId)
    : IRequest<ProjectResponse>, IRequireProjectOwner;