using FluentValidation;

namespace TeamDock.Application.Features.Memberships.AddWorkspaceMember;

public class AddWorkspaceMemberCommandValidator : AbstractValidator<AddWorkspaceMemberCommand>
{
    public AddWorkspaceMemberCommandValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Provide an email or choose a person.")
            .When(x => x.UserId is null);

        RuleFor(x => x.Email)
            .EmailAddress()
            .MaximumLength(256)
            .When(x => !string.IsNullOrWhiteSpace(x.Email));

        RuleFor(x => x.UserId)
            .Null().WithMessage("Provide either an email or a person, not both.")
            .When(x => !string.IsNullOrWhiteSpace(x.Email));

        RuleFor(x => x.UserId)
            .NotEqual(Guid.Empty)
            .When(x => x.UserId.HasValue);
    }
}