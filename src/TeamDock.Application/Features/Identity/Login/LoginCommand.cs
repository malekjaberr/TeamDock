using MediatR;

namespace TeamDock.Application.Features.Identity.Login;

public record LoginCommand(string Email, string Password) : IRequest<LoginResponse>;

public record LoginResponse(
    string AccessToken,
    DateTime ExpiresAtUtc,
    Guid UserId,
    string Email,
    string DisplayName,
    string RefreshToken);