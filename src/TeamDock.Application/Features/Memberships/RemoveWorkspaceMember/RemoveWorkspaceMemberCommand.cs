using MediatR;
using TeamDock.Application.Common.Security;

namespace TeamDock.Application.Features.Memberships.RemoveWorkspaceMember;

public record RemoveWorkspaceMemberCommand(Guid WorkspaceId, Guid TargetUserId)
    : IRequest, IRequireWorkspaceOwner;