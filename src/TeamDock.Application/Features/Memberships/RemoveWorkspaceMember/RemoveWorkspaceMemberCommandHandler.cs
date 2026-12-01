using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Memberships.RemoveWorkspaceMember;

public class RemoveWorkspaceMemberCommandHandler : IRequestHandler<RemoveWorkspaceMemberCommand>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public RemoveWorkspaceMemberCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task Handle(
        RemoveWorkspaceMemberCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var myMembership = await _db.WorkspaceMemberships
            .AsNoTracking()
            .FirstOrDefaultAsync(
                m => m.WorkspaceId == request.WorkspaceId && m.UserId == userId,
                cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        if (myMembership.Role != WorkspaceRole.Owner)
            throw new ForbiddenException("Only the workspace owner can remove members.");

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