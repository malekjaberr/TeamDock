using MediatR;
using TeamDock.Application.Common.Security;
namespace TeamDock.Application.Features.Memberships.GetWorkspaceMembers;

public record GetWorkspaceMembersQuery(Guid WorkspaceId)
    : IRequest<IReadOnlyList<MemberResponse>>, IRequireWorkspaceMember;

public record MemberResponse(
    Guid UserId,
    string Email,
    string DisplayName,
    string Role,
    DateTime JoinedAt);