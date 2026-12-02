using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Memberships.GetWorkspaceMembers;

namespace TeamDock.Application.Features.Memberships.AddWorkspaceMember;

public record AddWorkspaceMemberCommand(Guid WorkspaceId, string Email)
    : IRequest<MemberResponse>, IRequireWorkspaceOwner;