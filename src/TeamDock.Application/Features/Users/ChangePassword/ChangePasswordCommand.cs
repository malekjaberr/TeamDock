using MediatR;

namespace TeamDock.Application.Features.Users.ChangePassword;

public record ChangePasswordCommand(string CurrentPassword, string NewPassword)
    : IRequest<ChangePasswordResponse>;

public record ChangePasswordResponse(string AccessToken, DateTime ExpiresAtUtc, string RefreshToken);