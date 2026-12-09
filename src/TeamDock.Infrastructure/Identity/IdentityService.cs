using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;

namespace TeamDock.Infrastructure.Identity;

public class IdentityService : IIdentityService
{
    private readonly UserManager<ApplicationUser> _userManager;

    public IdentityService(UserManager<ApplicationUser> userManager)
    {
        _userManager = userManager;
    }

    public async Task<RegisterUserResult> RegisterAsync(
        string email,
        string password,
        string displayName,
        CancellationToken cancellationToken)
    {
        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            DisplayName = displayName
        };

        var result = await _userManager.CreateAsync(user, password);

        if (!result.Succeeded)
        {
            var errors = result.Errors.Select(e => e.Description).ToList();
            return new RegisterUserResult(false, null, errors);
        }

        return new RegisterUserResult(true, user.Id, []);
    }


    public async Task<LoginUserResult> LoginAsync(
    string email,
    string password,
    CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(email);

        if (user is null)
            return new LoginUserResult(LoginStatus.InvalidCredentials, null, null, null);

        if (await _userManager.IsLockedOutAsync(user))
            return new LoginUserResult(LoginStatus.LockedOut, null, null, null);

        var passwordValid = await _userManager.CheckPasswordAsync(user, password);

        if (!passwordValid)
        {
            await _userManager.AccessFailedAsync(user);
            return new LoginUserResult(LoginStatus.InvalidCredentials, null, null, null);
        }

        await _userManager.ResetAccessFailedCountAsync(user);

        return new LoginUserResult(
    LoginStatus.Succeeded, user.Id, user.Email, user.DisplayName, user.SecurityStamp);
    }
    public async Task<UserProfileResult?> GetProfileAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());

        return user is null
            ? null
            : new UserProfileResult(user.Id, user.Email!, user.DisplayName);
    }

    public async Task<bool> UpdateDisplayNameAsync(
    Guid userId,
    string displayName,
    CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());

        if (user is null)
            return false;

        user.DisplayName = displayName;

        var result = await _userManager.UpdateAsync(user);
        return result.Succeeded;
    }

    public async Task<IReadOnlyDictionary<Guid, UserProfileResult>> GetUsersByIdsAsync(
    IEnumerable<Guid> userIds,
    CancellationToken cancellationToken)
    {
        var ids = userIds.Distinct().ToList();

        return await _userManager.Users
            .AsNoTracking()
            .Where(u => ids.Contains(u.Id))
            .Select(u => new UserProfileResult(u.Id, u.Email!, u.DisplayName))
            .ToDictionaryAsync(u => u.UserId, cancellationToken);
    }
    public async Task<UserProfileResult?> FindByEmailAsync(
    string email,
    CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(email);

        return user is null
            ? null
            : new UserProfileResult(user.Id, user.Email!, user.DisplayName);
    }

    public async Task<ChangePasswordResult> ChangePasswordAsync(
    Guid userId,
    string currentPassword,
    string newPassword,
    CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());

        if (user is null)
            return new ChangePasswordResult(ChangePasswordStatus.UserNotFound, []);

        if (await _userManager.IsLockedOutAsync(user))
            return new ChangePasswordResult(ChangePasswordStatus.LockedOut, []);

        // Verifies the current password, validates the new one against the policy,
        // saves the new hash and rotates the security stamp.
        var result = await _userManager.ChangePasswordAsync(user, currentPassword, newPassword);

        if (!result.Succeeded)
        {
            if (result.Errors.Any(e => e.Code == "PasswordMismatch"))
            {
                // A wrong current password counts toward lockout, like a failed login.
                await _userManager.AccessFailedAsync(user);
                return new ChangePasswordResult(ChangePasswordStatus.InvalidCurrentPassword, []);
            }

            return new ChangePasswordResult(
                ChangePasswordStatus.PolicyFailed,
                result.Errors.Select(e => e.Description).ToList());
        }

        await _userManager.ResetAccessFailedCountAsync(user);

        return new ChangePasswordResult(
            ChangePasswordStatus.Succeeded, [], user.Email, user.DisplayName, user.SecurityStamp);
    }

    public async Task<bool> IsSecurityStampValidAsync(
        Guid userId,
        string securityStamp,
        CancellationToken cancellationToken)
    {
        var current = await _userManager.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => u.SecurityStamp)
            .FirstOrDefaultAsync(cancellationToken);

        return current is not null && current == securityStamp;
    }

}
