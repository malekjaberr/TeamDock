using MediatR;
using TeamDock.Application.Features.Workspaces.CreateWorkspace;

namespace TeamDock.Application.Features.Workspaces.GetMyWorkspaces;

public record GetMyWorkspacesQuery : IRequest<IReadOnlyList<WorkspaceResponse>>;