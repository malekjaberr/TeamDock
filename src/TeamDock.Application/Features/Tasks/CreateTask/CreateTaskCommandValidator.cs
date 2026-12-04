using FluentValidation;

namespace TeamDock.Application.Features.Tasks.CreateTask;

public class CreateTaskCommandValidator : AbstractValidator<CreateTaskCommand>
{
    public CreateTaskCommandValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Description).MaximumLength(2000);
        RuleFor(x => x.Priority).IsInEnum();
        RuleFor(x => x.DueDate)
            .Must(d => d is null || d.Value.ToUniversalTime() > DateTime.UtcNow)
            .WithMessage("Due date must be in the future.");
    }
}