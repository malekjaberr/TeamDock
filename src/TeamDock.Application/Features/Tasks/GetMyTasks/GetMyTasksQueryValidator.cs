using FluentValidation;

namespace TeamDock.Application.Features.Tasks.GetMyTasks;

public class GetMyTasksQueryValidator : AbstractValidator<GetMyTasksQuery>
{
    public GetMyTasksQueryValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 50);
        RuleFor(x => x.Status).IsInEnum().When(x => x.Status.HasValue);
        RuleFor(x => x.Priority).IsInEnum().When(x => x.Priority.HasValue);
        RuleFor(x => x.Due).IsInEnum().When(x => x.Due.HasValue);
        RuleFor(x => x.Search).MaximumLength(100);
    }
}