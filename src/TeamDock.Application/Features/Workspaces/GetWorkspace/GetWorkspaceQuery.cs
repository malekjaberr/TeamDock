using MediatR;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.GetWorkspace;

public record GetWorkspaceQuery(Guid WorkspaceId) : IRequest<WorkspaceResponse>;