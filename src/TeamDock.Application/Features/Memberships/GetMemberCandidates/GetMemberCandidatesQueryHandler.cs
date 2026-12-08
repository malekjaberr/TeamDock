using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Memberships.GetMemberCandidates;

public class GetMemberCandidatesQueryHandler
    : IRequestHandler<GetMemberCandidatesQuery, IReadOnlyList<MemberCandidateResponse>>
{
    private const int MaxResults = 20;
    private const int MaxSharedNames = 3;

    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IIdentityService _identityService;

    public GetMemberCandidatesQueryHandler(
        IApplicationDbContext db,
        ICurrentUser currentUser,
        IIdentityService identityService)
    {
        _db = db;
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task<IReadOnlyList<MemberCandidateResponse>> Handle(
        GetMemberCandidatesQuery request,
        CancellationToken cancellationToken)
    {
        var me = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var isArchived = await _db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == request.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        if (isArchived)
            throw new ConflictException("Archived workspaces cannot be modified.");

        // Workspaces I belong to, and people who are already in this workspace.
        // The current user is an owner here, so they are excluded automatically.
        var myWorkspaceIds = _db.WorkspaceMemberships
            .Where(m => m.UserId == me)
            .Select(m => m.WorkspaceId);

        var currentMembers = _db.WorkspaceMemberships
            .Where(m => m.WorkspaceId == request.WorkspaceId)
            .Select(m => m.UserId);

        var shared = await _db.WorkspaceMemberships
            .AsNoTracking()
            .Where(m => myWorkspaceIds.Contains(m.WorkspaceId) && !currentMembers.Contains(m.UserId))
            .Join(_db.Workspaces, m => m.WorkspaceId, w => w.Id, (m, w) => new { m.UserId, w.Name })
            .ToListAsync(cancellationToken);

        var workspacesByUser = shared
            .GroupBy(x => x.UserId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(x => x.Name).Distinct().OrderBy(n => n).ToList());

        var users = await _identityService.GetUsersByIdsAsync(workspacesByUser.Keys, cancellationToken);

        var term = request.Search?.Trim();

        return workspacesByUser
            .Where(kv => users.ContainsKey(kv.Key))
            .Select(kv =>
            {
                var user = users[kv.Key];
                return new MemberCandidateResponse(
                    user.UserId,
                    user.DisplayName,
                    user.Email,
                    kv.Value.Take(MaxSharedNames).ToList(),
                    kv.Value.Count);
            })
            .Where(c => string.IsNullOrEmpty(term)
                        || c.DisplayName.Contains(term, StringComparison.OrdinalIgnoreCase))
            .OrderBy(c => c.DisplayName, StringComparer.OrdinalIgnoreCase)
            .Take(MaxResults)
            .ToList();
    }
}