using MediatR;
using Microsoft.Extensions.Logging;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Identity.Login;

public class LoginCommandHandler : IRequestHandler<LoginCommand, LoginResponse>
{
    private readonly IIdentityService _identityService;
    private readonly IApplicationDbContext _db;
    private readonly ISessionService _sessions;
    private readonly ILogger<LoginCommandHandler> _logger;

    public LoginCommandHandler(
        IIdentityService identityService,
        IApplicationDbContext db,
        ISessionService sessions,
        ILogger<LoginCommandHandler> logger)
    {
        _identityService = identityService;
        _db = db;
        _sessions = sessions;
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

        var user = new SessionUser(
            result.UserId!.Value, result.Email!, result.DisplayName!, result.SecurityStamp!);
        var tokens = await _db.WithLockAsync(user.UserId, async () =>
        {
            // The password may have been changed since it was checked above.
            if (!await _identityService.IsSecurityStampValidAsync(user.UserId, user.SecurityStamp, cancellationToken))
                throw new UnauthorizedException("Invalid email or password.");

            var started = _sessions.Start(user);
            await _db.SaveChangesAsync(cancellationToken);
            return started;
        }, cancellationToken);

        return new LoginResponse(
            tokens.AccessToken, tokens.ExpiresAtUtc,
            user.UserId, user.Email, user.DisplayName, tokens.RefreshToken);
    }
}