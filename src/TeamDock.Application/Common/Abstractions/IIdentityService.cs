namespace TeamDock.Application.Common.Abstractions;

public record RegisterUserResult(bool Succeeded, Guid? UserId, IReadOnlyList<string> Errors);

public enum LoginStatus
{
    Succeeded,
    InvalidCredentials,
    LockedOut
}

public record LoginUserResult(
    LoginStatus Status,
    Guid? UserId,
    string? Email,
    string? DisplayName);

public interface IIdentityService
{
    Task<RegisterUserResult> RegisterAsync(
        string email,
        string password,
        string displayName,
        CancellationToken cancellationToken);

    Task<LoginUserResult> LoginAsync(
        string email,
        string password,
        CancellationToken cancellationToken);
}