using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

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
            : new UserProfileResult(user.Id, user.Email!, user.DisplayName, user.EmailConfirmed);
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
            .Select(u => new UserProfileResult(u.Id, u.Email!, u.DisplayName, u.EmailConfirmed))
            .ToDictionaryAsync(u => u.UserId, cancellationToken);
    }
    public async Task<UserProfileResult?> FindByEmailAsync(
    string email,
    CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(email);

        return user is null
            ? null
            : new UserProfileResult(user.Id, user.Email!, user.DisplayName, user.EmailConfirmed);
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

    public Task<SessionUser?> GetSessionUserAsync(Guid userId, CancellationToken cancellationToken) =>
        _userManager.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new SessionUser(u.Id, u.Email!, u.DisplayName, u.SecurityStamp!))
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<string>> ResetPasswordAsync(
        Guid userId, string newPassword, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString())
            ?? throw new NotFoundException("User not found.");

        var errors = new List<string>();
        foreach (var validator in _userManager.PasswordValidators)
        {
            var validation = await validator.ValidateAsync(_userManager, user, newPassword);
            errors.AddRange(validation.Errors.Select(e => e.Description));
        }
        if (errors.Count > 0)
            return errors;

        user.PasswordHash = _userManager.PasswordHasher.HashPassword(user, newPassword);
        user.AccessFailedCount = 0;
        user.LockoutEnd = null;
        // The link was sent to this address, so opening it proves the address too.
        user.EmailConfirmed = true;

        // Also saves the user.
        var result = await _userManager.UpdateSecurityStampAsync(user);
        return result.Succeeded
            ? []
            : throw new ConflictException("The password could not be changed. Try again.");
    }

    public async Task ConfirmEmailAsync(Guid userId, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString())
            ?? throw new NotFoundException("User not found.");

        user.EmailConfirmed = true;
        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
            throw new ConflictException("The email could not be verified. Try again.");
    }

}
