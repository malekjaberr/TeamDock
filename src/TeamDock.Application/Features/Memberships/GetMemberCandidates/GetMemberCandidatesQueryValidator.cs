using FluentValidation;

namespace TeamDock.Application.Features.Memberships.GetMemberCandidates;

public class GetMemberCandidatesQueryValidator : AbstractValidator<GetMemberCandidatesQuery>
{
    public GetMemberCandidatesQueryValidator()
    {
        RuleFor(x => x.Search).MaximumLength(100);
    }
}