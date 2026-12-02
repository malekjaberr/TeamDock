using TeamDock.Application.Common.Abstractions;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Common.Security;

public class WorkspaceContext : IWorkspaceContext
{
    private WorkspaceMembership? _membership;

    public WorkspaceMembership Membership =>
        _membership ?? throw new InvalidOperationException(
            "Workspace access was not checked. Mark the request with IRequireWorkspaceMember or IRequireWorkspaceOwner.");

    public void Set(WorkspaceMembership membership) => _membership = membership;
}