using MediatR;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Users.GetProfile;

namespace TeamDock.Application.Features.Users.UpdateProfile;

public class UpdateProfileCommandHandler : IRequestHandler<UpdateProfileCommand, ProfileResponse>
{
    private readonly ICurrentUser _currentUser;
    private readonly IIdentityService _identityService;
    private readonly IEmailQueue _emailQueue;

    public UpdateProfileCommandHandler(
        ICurrentUser currentUser, IIdentityService identityService, IEmailQueue emailQueue)
    {
        _currentUser = currentUser;
        _identityService = identityService;
        _emailQueue = emailQueue;
    }

    public async Task<ProfileResponse> Handle(
        UpdateProfileCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var updated = await _identityService.UpdateDisplayNameAsync(
            userId, request.DisplayName.Trim(), cancellationToken);

        if (!updated)
            throw new NotFoundException("User not found.");

        var profile = await _identityService.GetProfileAsync(userId, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        return new ProfileResponse(
            profile.UserId, profile.Email, profile.DisplayName, profile.EmailConfirmed, _emailQueue.IsEnabled);
    }
}