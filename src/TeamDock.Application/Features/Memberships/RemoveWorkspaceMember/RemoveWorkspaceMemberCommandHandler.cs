using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Memberships.RemoveWorkspaceMember;

public class RemoveWorkspaceMemberCommandHandler : IRequestHandler<RemoveWorkspaceMemberCommand>
{
    private readonly IApplicationDbContext _db;
    private readonly IWorkspaceAccess _access;

    public RemoveWorkspaceMemberCommandHandler(IApplicationDbContext db, IWorkspaceAccess access)
    {
        _db = db;
        _access = access;
    }

    public async Task Handle(
        RemoveWorkspaceMemberCommand request,
        CancellationToken cancellationToken)
    {
        await _access.RequireOwnerAsync(request.WorkspaceId, cancellationToken);

        var workspace = await _db.Workspaces
            .FirstOrDefaultAsync(w => w.Id == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        var target = await _db.WorkspaceMemberships
            .FirstOrDefaultAsync(
                m => m.WorkspaceId == request.WorkspaceId && m.UserId == request.TargetUserId,
                cancellationToken)
            ?? throw new NotFoundException("Member not found.");

        workspace.EnsureMemberCanBeRemoved(target);

        _db.WorkspaceMemberships.Remove(target);
        await _db.SaveChangesAsync(cancellationToken);
    }
}