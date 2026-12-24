using FluentValidation.Results;
using TeamDock.Domain.Identity;

namespace TeamDock.Application.Features.Identity;

internal static class UserActionTokens
{
    private static readonly TimeSpan Cooldown = TimeSpan.FromMinutes(1);

    /// Replaces older tokens of the same kind. Null when one was sent a moment ago.
    public static async Task<string?> IssueActionTokenAsync(
        this IApplicationDbContext db, Guid userId, UserActionPurpose purpose, CancellationToken cancellationToken)
    {
        var open = await db.UserActionTokens
            .Where(t => t.UserId == userId && t.Purpose == purpose && t.UsedAt == null)
            .ToListAsync(cancellationToken);

        if (open.Any(t => t.CreatedAt > DateTime.UtcNow - Cooldown))
            return null;

        db.UserActionTokens.RemoveRange(open);
        var (token, hash) = SecureToken.Create();
        db.UserActionTokens.Add(UserActionToken.Create(userId, purpose, hash));
        return token;
    }

    public static async Task<UserActionToken> RequireActionTokenAsync(
        this IApplicationDbContext db, string token, UserActionPurpose purpose, CancellationToken cancellationToken)
    {
        var hash = SecureToken.Hash(token);
        var found = await db.UserActionTokens.FirstOrDefaultAsync(
            t => t.TokenHash == hash && t.Purpose == purpose, cancellationToken);

        return found is { IsUsable: true }
            ? found
            : throw new BadRequestException("This link is invalid or has expired. Request a new one.");
    }
}

/// Same answer and roughly the same time for every address, so it never reveals who is registered.
public record ForgotPasswordCommand(string Email) : IRequest;

public class ForgotPasswordCommandValidator : AbstractValidator<ForgotPasswordCommand>
{
    public ForgotPasswordCommandValidator() => RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
}

public class ForgotPasswordCommandHandler(
    IApplicationDbContext db, IIdentityService identityService, IEmailQueue emailQueue, IAppLinks links)
    : IRequestHandler<ForgotPasswordCommand>
{
    public async Task Handle(ForgotPasswordCommand request, CancellationToken cancellationToken)
    {
        if (!emailQueue.IsEnabled)
            throw new ConflictException("This server is not set up to send email, so passwords cannot be reset here.");

        var minimumDuration = Task.Delay(TimeSpan.FromMilliseconds(400), cancellationToken);
        await SendAsync(request.Email.Trim(), cancellationToken);
        await minimumDuration;
    }

    private async Task SendAsync(string email, CancellationToken cancellationToken)
    {
        var user = await identityService.FindByEmailAsync(email, cancellationToken);
        if (user is null)
            return;

        var token = await db.IssueActionTokenAsync(user.UserId, UserActionPurpose.ResetPassword, cancellationToken);
        if (token is null)
            return;

        emailQueue.Enqueue(user.Email, new EmailContent(
            "Reset your TeamDock password",
            "Reset your password",
            "Someone asked to reset the password of this account. The link works once and expires in 30 minutes.\nIf it was not you, ignore this email: your password has not changed.",
            "Choose a new password",
            links.ResetPassword(token)));
        await db.SaveChangesAsync(cancellationToken);
    }
}

public record ResetPasswordCommand(string Token, string NewPassword) : IRequest;

public class ResetPasswordCommandValidator : AbstractValidator<ResetPasswordCommand>
{
    public ResetPasswordCommandValidator()
    {
        RuleFor(x => x.Token).NotEmpty().MaximumLength(128);
        // Strength rules stay in Identity (single source of truth).
        RuleFor(x => x.NewPassword).NotEmpty().MaximumLength(128);
    }
}

public class ResetPasswordCommandHandler(
    IApplicationDbContext db, IIdentityService identityService, ISessionService sessions)
    : IRequestHandler<ResetPasswordCommand>
{
    public async Task Handle(ResetPasswordCommand request, CancellationToken cancellationToken)
    {
        var token = await db.RequireActionTokenAsync(request.Token, UserActionPurpose.ResetPassword, cancellationToken);

        // Marked before the password is written: both are saved in one transaction.
        token.Use();
        var errors = await db.WithLockAsync(token.UserId, async () =>
        {
            await sessions.EndAllAsync(token.UserId, cancellationToken);
            return await identityService.ResetPasswordAsync(token.UserId, request.NewPassword, cancellationToken);
        }, cancellationToken);

        if (errors.Count > 0)
            throw new ValidationException(errors.Select(e => new ValidationFailure("NewPassword", e)));
    }
}

public record SendEmailConfirmationCommand : IRequest;

public class SendEmailConfirmationCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService,
    IEmailQueue emailQueue, IAppLinks links)
    : IRequestHandler<SendEmailConfirmationCommand>
{
    public async Task Handle(SendEmailConfirmationCommand request, CancellationToken cancellationToken)
    {
        var user = await identityService.GetProfileAsync(currentUser.RequireUserId(), cancellationToken)
            ?? throw new NotFoundException("User not found.");

        if (user.EmailConfirmed)
            throw new ConflictException("Your email is already verified.");
        if (!emailQueue.IsEnabled)
            throw new ConflictException("This server is not set up to send email.");

        await db.QueueEmailConfirmationAsync(user, emailQueue, links, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }
}

internal static class EmailConfirmation
{
    public static async Task QueueEmailConfirmationAsync(
        this IApplicationDbContext db, UserProfileResult user, IEmailQueue emailQueue, IAppLinks links,
        CancellationToken cancellationToken)
    {
        var token = await db.IssueActionTokenAsync(user.UserId, UserActionPurpose.ConfirmEmail, cancellationToken);
        if (token is null)
            return;

        emailQueue.Enqueue(user.Email, new EmailContent(
            "Verify your email for TeamDock",
            "Verify your email",
            "Confirm that this address belongs to you. The link expires in 24 hours.\nIf you did not create a TeamDock account, ignore this email.",
            "Verify email",
            links.ConfirmEmail(token)));
    }
}

public record ConfirmEmailCommand(string Token) : IRequest;

public class ConfirmEmailCommandValidator : AbstractValidator<ConfirmEmailCommand>
{
    public ConfirmEmailCommandValidator() => RuleFor(x => x.Token).NotEmpty().MaximumLength(128);
}

public class ConfirmEmailCommandHandler(IApplicationDbContext db, IIdentityService identityService)
    : IRequestHandler<ConfirmEmailCommand>
{
    public async Task Handle(ConfirmEmailCommand request, CancellationToken cancellationToken)
    {
        var token = await db.RequireActionTokenAsync(request.Token, UserActionPurpose.ConfirmEmail, cancellationToken);
        token.Use();
        await identityService.ConfirmEmailAsync(token.UserId, cancellationToken);
    }
}
