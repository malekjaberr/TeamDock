using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Memberships.GetWorkspaceMembers;

public class GetWorkspaceMembersQueryHandler
    : IRequestHandler<GetWorkspaceMembersQuery, IReadOnlyList<MemberResponse>>
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IIdentityService _identityService;

    public GetWorkspaceMembersQueryHandler(
        IApplicationDbContext db,
        ICurrentUser currentUser,
        IIdentityService identityService)
    {
        _db = db;
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task<IReadOnlyList<MemberResponse>> Handle(
        GetWorkspaceMembersQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var isMember = await _db.WorkspaceMemberships
            .AsNoTracking()
            .AnyAsync(
                m => m.WorkspaceId == request.WorkspaceId && m.UserId == userId,
                cancellationToken);

        if (!isMember)
            throw new NotFoundException("Workspace not found.");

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