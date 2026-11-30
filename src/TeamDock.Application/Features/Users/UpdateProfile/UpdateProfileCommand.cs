using MediatR;
using TeamDock.Application.Features.Users.GetProfile;

namespace TeamDock.Application.Features.Users.UpdateProfile;

public record UpdateProfileCommand(string DisplayName) : IRequest<ProfileResponse>;