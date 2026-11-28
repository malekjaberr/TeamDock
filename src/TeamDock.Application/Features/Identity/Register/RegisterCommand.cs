using MediatR;

namespace TeamDock.Application.Features.Identity.Register;

public record RegisterCommand(
    string Email,
    string Password,
    string DisplayName) : IRequest<RegisterResponse>;

public record RegisterResponse(Guid UserId, string Email, string DisplayName);