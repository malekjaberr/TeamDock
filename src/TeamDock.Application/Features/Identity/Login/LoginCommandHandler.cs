using MediatR;
using Microsoft.Extensions.Logging;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Identity.Login;

public class LoginCommandHandler : IRequestHandler<LoginCommand, LoginResponse>
{
    private readonly IIdentityService _identityService;
    private readonly IJwtTokenGenerator _tokenGenerator;
    private readonly ILogger<LoginCommandHandler> _logger;

    public LoginCommandHandler(
        IIdentityService identityService,
        IJwtTokenGenerator tokenGenerator,
        ILogger<LoginCommandHandler> logger)
    {
        _identityService = identityService;
        _tokenGenerator = tokenGenerator;
        _logger = logger;
    }

    public async Task<LoginResponse> Handle(
        LoginCommand request,
        CancellationToken cancellationToken)
    {
        var result = await _identityService.LoginAsync(
            request.Email,
            request.Password,
            cancellationToken);

        if (result.Status == LoginStatus.LockedOut)
        {
            _logger.LogWarning("Login attempt on locked-out account");
            throw new ForbiddenException("Account is temporarily locked. Try again later.");
        }

        if (result.Status != LoginStatus.Succeeded)
            throw new UnauthorizedException("Invalid email or password.");

        var token = _tokenGenerator.Generate(
                    result.UserId!.Value,
                    result.Email!,
                    result.DisplayName!,
                    result.SecurityStamp!);

        return new LoginResponse(
            token.Token,
            token.ExpiresAtUtc,
            result.UserId.Value,
            result.Email!,
            result.DisplayName!);
    }
}