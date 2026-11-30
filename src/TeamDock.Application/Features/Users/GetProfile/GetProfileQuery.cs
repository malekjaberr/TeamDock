using MediatR;

namespace TeamDock.Application.Features.Users.GetProfile;

public record GetProfileQuery : IRequest<ProfileResponse>;

public record ProfileResponse(Guid UserId, string Email, string DisplayName);