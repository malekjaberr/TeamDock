using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;

namespace TeamDock.Application.Features.Memberships.GetWorkspaceMembers;

public class GetWorkspaceMembersQueryHandler
    : IRequestHandler<GetWorkspaceMembersQuery, IReadOnlyList<MemberResponse>>
{
    private readonly IApplicationDbContext _db;
    private readonly IWorkspaceAccess _access;
    private readonly IIdentityService _identityService;

    public GetWorkspaceMembersQueryHandler(
        IApplicationDbContext db,
        IWorkspaceAccess access,
        IIdentityService identityService)
    {
        _db = db;
        _access = access;
        _identityService = identityService;
    }

    public async Task<IReadOnlyList<MemberResponse>> Handle(
        GetWorkspaceMembersQuery request,
        CancellationToken cancellationToken)
    {
        await _access.RequireMemberAsync(request.WorkspaceId, cancellationToken);

        var memberships = await _db.WorkspaceMemberships
            .AsNoTracking()
            .Where(m => m.WorkspaceId == request.WorkspaceId)
            .OrderBy(m => m.JoinedAt)
            .ToListAsync(cancellationToken);

        var users = await _identityService.GetUsersByIdsAsync(
            memberships.Select(m => m.UserId),
            cancellationToken);

        return memberships
            .Where(m => users.ContainsKey(m.UserId))
            .Select(m =>
            {
                var u = users[m.UserId];
                return new MemberResponse(
                    m.UserId, u.Email, u.DisplayName, m.Role.ToString(), m.JoinedAt);
            })
            .ToList();
    }
}