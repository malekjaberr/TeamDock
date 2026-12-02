using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.UpdateWorkspace;

public record UpdateWorkspaceCommand(Guid WorkspaceId, string Name, string? Description)
    : IRequest<WorkspaceResponse>, IRequireWorkspaceOwner;