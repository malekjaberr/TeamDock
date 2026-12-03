using FluentValidation;

namespace TeamDock.Application.Features.Projects.CreateProject;

public class CreateProjectCommandValidator : AbstractValidator<CreateProjectCommand>
{
    public CreateProjectCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Description).MaximumLength(1000);
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Deadline)
            .Must(d => d is null || d.Value.ToUniversalTime() > DateTime.UtcNow)
            .WithMessage("Deadline must be in the future.");
    }
}