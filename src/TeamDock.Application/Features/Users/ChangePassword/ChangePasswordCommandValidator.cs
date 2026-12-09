using FluentValidation;

namespace TeamDock.Application.Features.Users.ChangePassword;

public class ChangePasswordCommandValidator : AbstractValidator<ChangePasswordCommand>
{
    public ChangePasswordCommandValidator()
    {
        RuleFor(x => x.CurrentPassword).NotEmpty().MaximumLength(128);

        // Strength rules stay in Identity (single source of truth).
        RuleFor(x => x.NewPassword)
            .NotEmpty().MaximumLength(128)
            .NotEqual(x => x.CurrentPassword)
            .WithMessage("The new password must be different from the current one.");
    }
}