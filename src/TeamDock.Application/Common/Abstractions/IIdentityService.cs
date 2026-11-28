namespace TeamDock.Application.Common.Abstractions;

public record RegisterUserResult(bool Succeeded, Guid? UserId, IReadOnlyList<string> Errors);

public interface IIdentityService
{
    Task<RegisterUserResult> RegisterAsync(
        string email,
        string password,
        string displayName,
        CancellationToken cancellationToken);
}