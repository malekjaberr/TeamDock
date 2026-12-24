using MediatR;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Users.GetProfile;

public class GetProfileQueryHandler : IRequestHandler<GetProfileQuery, ProfileResponse>
{
    private readonly ICurrentUser _currentUser;
    private readonly IIdentityService _identityService;
    private readonly IEmailQueue _emailQueue;

    public GetProfileQueryHandler(
        ICurrentUser currentUser, IIdentityService identityService, IEmailQueue emailQueue)
    {
        _currentUser = currentUser;
        _identityService = identityService;
        _emailQueue = emailQueue;
    }

    public async Task<ProfileResponse> Handle(
        GetProfileQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var profile = await _identityService.GetProfileAsync(userId, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        return new ProfileResponse(
            profile.UserId, profile.Email, profile.DisplayName, profile.EmailConfirmed, _emailQueue.IsEnabled);
    }
}