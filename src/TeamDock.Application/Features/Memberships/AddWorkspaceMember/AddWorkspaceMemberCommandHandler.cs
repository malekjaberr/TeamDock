using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Memberships.GetWorkspaceMembers;

namespace TeamDock.Application.Features.Memberships.AddWorkspaceMember;

public class AddWorkspaceMemberCommandHandler
    : IRequestHandler<AddWorkspaceMemberCommand, MemberResponse>
{
    private readonly IApplicationDbContext _db;
    private readonly IWorkspaceAccess _access;
    private readonly IIdentityService _identityService;

    public AddWorkspaceMemberCommandHandler(
        IApplicationDbContext db,
        IWorkspaceAccess access,
        IIdentityService identityService)
    {
        _db = db;
        _access = access;
        _identityService = identityService;
    }

    public async Task<MemberResponse> Handle(
        AddWorkspaceMemberCommand request,
        CancellationToken cancellationToken)
    {
        await _access.RequireOwnerAsync(request.WorkspaceId, cancellationToken);

        var workspace = await _db.Workspaces
            .FirstOrDefaultAsync(w => w.Id == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        var target = await _identityService.FindByEmailAsync(request.Email, cancellationToken)
            ?? throw new NotFoundException("No registered user with this email.");

        var alreadyMember = await _db.WorkspaceMemberships
            .AnyAsync(
                m => m.WorkspaceId == request.WorkspaceId && m.UserId == target.UserId,
                cancellationToken);

        if (alreadyMember)
            throw new ConflictException("User is already a member of this workspace.");

        var membership = workspace.AddMember(target.UserId);

        _db.WorkspaceMemberships.Add(membership);
        await _db.SaveChangesAsync(cancellationToken);

        return new MemberResponse(
            target.UserId,
            target.Email,
            target.DisplayName,
            membership.Role.ToString(),
            membership.JoinedAt);
    }
}