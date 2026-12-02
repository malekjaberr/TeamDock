using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Common.Abstractions;

public interface IWorkspaceContext
{
    WorkspaceMembership Membership { get; }
    void Set(WorkspaceMembership membership);
}