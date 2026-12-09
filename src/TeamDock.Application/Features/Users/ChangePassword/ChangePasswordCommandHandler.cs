using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Users.ChangePassword;

public class ChangePasswordCommandHandler
    : IRequestHandler<ChangePasswordCommand, ChangePasswordResponse>
{
    private readonly ICurrentUser _currentUser;
    private readonly IIdentityService _identityService;
    private readonly IJwtTokenGenerator _tokenGenerator;
    private readonly ILogger<ChangePasswordCommandHandler> _logger;

    public ChangePasswordCommandHandler(
        ICurrentUser currentUser,
        IIdentityService identityService,
        IJwtTokenGenerator tokenGenerator,
        ILogger<ChangePasswordCommandHandler> logger)
    {
        _currentUser = currentUser;
        _identityService = identityService;
        _tokenGenerator = tokenGenerator;
        _logger = logger;
    }

    public async Task<ChangePasswordResponse> Handle(
        ChangePasswordCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _identityService.ChangePasswordAsync(
            userId, request.CurrentPassword, request.NewPassword, cancellationToken);

        switch (result.Status)
        {
            case ChangePasswordStatus.LockedOut:
                _logger.LogWarning("Password change attempt on locked-out account {UserId}", userId);
                throw new ForbiddenException("Account is temporarily locked. Try again later.");

            case ChangePasswordStatus.UserNotFound:
                throw new NotFoundException("User not found.");

            case ChangePasswordStatus.InvalidCurrentPassword:
                // 400, not 401: the session is fine, only this field is wrong.
                throw new ValidationException(new[]
                {
                    new ValidationFailure("CurrentPassword", "The current password is incorrect.")
                });

            case ChangePasswordStatus.PolicyFailed:
                throw new ValidationException(
                    result.Errors.Select(e => new ValidationFailure("NewPassword", e)));
        }

        _logger.LogInformation("Password changed for user {UserId}", userId);

        // The security stamp changed, so every older token is now rejected.
        // Issue a fresh one so this session continues.
        var token = _tokenGenerator.Generate(
            userId, result.Email!, result.DisplayName!, result.SecurityStamp!);

        return new ChangePasswordResponse(token.Token, token.ExpiresAtUtc);
    }
}