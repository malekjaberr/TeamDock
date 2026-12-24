using TeamDock.Application.Features.Identity.Login;

namespace TeamDock.Application.Features.Identity;

public record RefreshSessionCommand(string RefreshToken) : IRequest<LoginResponse>;

public class RefreshSessionCommandValidator : AbstractValidator<RefreshSessionCommand>
{
    public RefreshSessionCommandValidator() => RuleFor(x => x.RefreshToken).NotEmpty().MaximumLength(128);
}

public class RefreshSessionCommandHandler(ISessionService sessions) : IRequestHandler<RefreshSessionCommand, LoginResponse>
{
    public async Task<LoginResponse> Handle(RefreshSessionCommand request, CancellationToken cancellationToken)
    {
        var (tokens, user) = await sessions.RefreshAsync(request.RefreshToken, cancellationToken);
        return new LoginResponse(
            tokens.AccessToken, tokens.ExpiresAtUtc, user.UserId, user.Email, user.DisplayName, tokens.RefreshToken);
    }
}

/// Needs no access token: holding the refresh token is enough to end its session.
public record LogoutCommand(string RefreshToken) : IRequest;

public class LogoutCommandValidator : AbstractValidator<LogoutCommand>
{
    public LogoutCommandValidator() => RuleFor(x => x.RefreshToken).NotEmpty().MaximumLength(128);
}

public class LogoutCommandHandler(ISessionService sessions) : IRequestHandler<LogoutCommand>
{
    public Task Handle(LogoutCommand request, CancellationToken cancellationToken) =>
        sessions.EndAsync(request.RefreshToken, cancellationToken);
}
