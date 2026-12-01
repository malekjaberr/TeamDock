using MediatR;

namespace TeamDock.Application.Features.Memberships.RemoveWorkspaceMember;

public record RemoveWorkspaceMemberCommand(Guid WorkspaceId, Guid TargetUserId) : IRequest;