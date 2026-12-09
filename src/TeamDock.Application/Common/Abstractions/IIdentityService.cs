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
    string? DisplayName,
    string? SecurityStamp = null);

public record UserProfileResult(Guid UserId, string Email, string DisplayName);

public enum ChangePasswordStatus
{
    Succeeded,
    InvalidCurrentPassword,
    PolicyFailed,
    LockedOut,
    UserNotFound
}

public record ChangePasswordResult(
    ChangePasswordStatus Status,
    IReadOnlyList<string> Errors,
    string? Email = null,
    string? DisplayName = null,
    string? SecurityStamp = null);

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

    Task<UserProfileResult?> GetProfileAsync(Guid userId,
     CancellationToken cancellationToken);

    Task<bool> UpdateDisplayNameAsync(
    Guid userId,
    string displayName,
    CancellationToken cancellationToken);

    Task<IReadOnlyDictionary<Guid, UserProfileResult>> GetUsersByIdsAsync(
    IEnumerable<Guid> userIds,
    CancellationToken cancellationToken);

    Task<UserProfileResult?> FindByEmailAsync(string email,
    CancellationToken cancellationToken);

    Task<ChangePasswordResult> ChangePasswordAsync(
    Guid userId, string currentPassword, string newPassword, CancellationToken cancellationToken);

    Task<bool> IsSecurityStampValidAsync(
        Guid userId, string securityStamp, CancellationToken cancellationToken);
}