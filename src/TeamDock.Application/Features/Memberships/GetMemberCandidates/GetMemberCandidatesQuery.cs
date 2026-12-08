using MediatR;
using TeamDock.Application.Common.Security;

namespace TeamDock.Application.Features.Memberships.GetMemberCandidates;

public record GetMemberCandidatesQuery(Guid WorkspaceId, string? Search)
    : IRequest<IReadOnlyList<MemberCandidateResponse>>, IRequireWorkspaceOwner;

public record MemberCandidateResponse(
    Guid UserId,
    string DisplayName,
    string Email,
    IReadOnlyList<string> SharedWorkspaces,
    int SharedWorkspaceCount);