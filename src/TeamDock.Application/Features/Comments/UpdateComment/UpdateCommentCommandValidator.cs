namespace TeamDock.Application.Features.Comments.UpdateComment;

public class UpdateCommentCommandValidator : AbstractValidator<UpdateCommentCommand>
{
    public UpdateCommentCommandValidator()
    {
        RuleFor(x => x.Content).NotEmpty().MaximumLength(2000);
        RuleFor(x => x.MentionedUserIds)
            .Must(ids => ids is null || ids.Count <= MentionService.MaxMentions)
            .WithMessage($"A comment can mention at most {MentionService.MaxMentions} people.");
    }
}
