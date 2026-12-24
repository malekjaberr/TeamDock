using TeamDock.Application.Features.Workspaces.CreateWorkspace;
using TeamDock.Domain.Notifications;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Workspaces;

public record UnarchiveWorkspaceCommand(Guid WorkspaceId) : IRequest<WorkspaceResponse>, IRequireWorkspaceOwner;

public class UnarchiveWorkspaceCommandHandler(IApplicationDbContext db, IWorkspaceContext context)
    : IRequestHandler<UnarchiveWorkspaceCommand, WorkspaceResponse>
{
    public async Task<WorkspaceResponse> Handle(UnarchiveWorkspaceCommand request, CancellationToken cancellationToken)
    {
        var workspace = await db.Workspaces.FirstOrDefaultAsync(w => w.Id == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        workspace.Unarchive();
        await db.SaveChangesAsync(cancellationToken);

        return new WorkspaceResponse(
            workspace.Id, workspace.Name, workspace.Description, workspace.CreatedAt,
            workspace.IsArchived, context.Membership.Role.ToString());
    }
}

public record TransferOwnershipCommand(Guid WorkspaceId, Guid NewOwnerUserId) : IRequest, IRequireWorkspaceOwner;

public class TransferOwnershipCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService, INotifier notifier)
    : IRequestHandler<TransferOwnershipCommand>
{
    public async Task Handle(TransferOwnershipCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var workspace = await db.GetWritableWorkspaceAsync(request.WorkspaceId, cancellationToken);

        // Role is a concurrency token: if either person changes role or leaves meanwhile, the
        // save fails instead of producing two owners or none.
        var memberships = await db.WorkspaceMemberships
            .Where(m => m.WorkspaceId == request.WorkspaceId
                        && (m.UserId == me || m.UserId == request.NewOwnerUserId))
            .ToListAsync(cancellationToken);

        var target = memberships.FirstOrDefault(m => m.UserId == request.NewOwnerUserId)
            ?? throw new NotFoundException("Member not found.");

        workspace.TransferOwnership(memberships.First(m => m.UserId == me), target);

        var actor = await identityService.GetProfileAsync(me, cancellationToken);
        await notifier.NotifyAsync(
            [target.UserId],
            new NotificationEvent(
                NotificationType.WorkspaceMembership, me,
                $"{actor?.DisplayName} made you the owner of \"{workspace.Name}\".", workspace.Id),
            cancellationToken);

        await db.SaveChangesAsync(cancellationToken);
    }
}

public record LeaveWorkspaceCommand(Guid WorkspaceId) : IRequest, IRequireWorkspaceMember;

public class LeaveWorkspaceCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<LeaveWorkspaceCommand>
{
    // Allowed in archived workspaces too: freezing the content must not trap people inside.
    public async Task Handle(LeaveWorkspaceCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var membership = await db.WorkspaceMemberships.FirstOrDefaultAsync(
                m => m.WorkspaceId == request.WorkspaceId && m.UserId == me, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        membership.EnsureCanLeave();

        await db.UnassignMemberTasksAsync(request.WorkspaceId, me, cancellationToken);
        db.WorkspaceMemberships.Remove(membership);
        await db.SaveChangesAsync(cancellationToken);
    }
}
