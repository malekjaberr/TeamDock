using MediatR;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Identity.Register;

public class RegisterCommandHandler : IRequestHandler<RegisterCommand, RegisterResponse>
{
    private readonly IIdentityService _identityService;

    public RegisterCommandHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<RegisterResponse> Handle(
        RegisterCommand request,
        CancellationToken cancellationToken)
    {
        var result = await _identityService.RegisterAsync(
            request.Email,
            request.Password,
            request.DisplayName,
            cancellationToken);

        if (!result.Succeeded)
            throw new ConflictException(string.Join(" ", result.Errors));

        return new RegisterResponse(result.UserId!.Value, request.Email, request.DisplayName);
    }
}