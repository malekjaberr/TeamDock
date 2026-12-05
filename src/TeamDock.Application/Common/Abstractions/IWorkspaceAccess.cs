using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Common.Abstractions;

public interface IWorkspaceAccess
{
    Task<WorkspaceMembership> RequireMemberAsync(
        Guid workspaceId, CancellationToken cancellationToken);

    Task<WorkspaceMembership> RequireOwnerAsync(
        Guid workspaceId, CancellationToken cancellationToken);

    Task<WorkspaceMembership> RequireProjectMemberAsync(
       Guid projectId, CancellationToken cancellationToken);

    Task<WorkspaceMembership> RequireProjectOwnerAsync(
        Guid projectId, CancellationToken cancellationToken);
    Task<WorkspaceMembership> RequireTaskMemberAsync(
        Guid taskId, CancellationToken cancellationToken);
    Task<WorkspaceMembership> RequireCommentMemberAsync(
        Guid commentId, CancellationToken cancellationToken);
}