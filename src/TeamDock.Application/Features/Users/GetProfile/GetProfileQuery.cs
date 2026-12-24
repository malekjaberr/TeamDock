using MediatR;

namespace TeamDock.Application.Features.Users.GetProfile;

public record GetProfileQuery : IRequest<ProfileResponse>;

/// EmailEnabled tells the client whether this server can send email at all.
public record ProfileResponse(
    Guid UserId, string Email, string DisplayName, bool EmailConfirmed, bool EmailEnabled);