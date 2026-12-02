using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.ArchiveWorkspace;

public record ArchiveWorkspaceCommand(Guid WorkspaceId)
    : IRequest<WorkspaceResponse>, IRequireWorkspaceOwner;