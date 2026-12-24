using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Checklists;

public record ChecklistItemResponse(Guid Id, string Text, bool IsDone);

public record GetChecklistQuery(Guid TaskId) : IRequest<IReadOnlyList<ChecklistItemResponse>>, IRequireTaskMember;

public class GetChecklistQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetChecklistQuery, IReadOnlyList<ChecklistItemResponse>>
{
    public async Task<IReadOnlyList<ChecklistItemResponse>> Handle(
        GetChecklistQuery request, CancellationToken cancellationToken) =>
        await db.ChecklistItems.AsNoTracking()
            .Where(c => c.TaskId == request.TaskId)
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .Select(c => new ChecklistItemResponse(c.Id, c.Text, c.IsDone))
            .ToListAsync(cancellationToken);
}

public record AddChecklistItemCommand(Guid TaskId, string Text) : IRequest<ChecklistItemResponse>, IRequireTaskMember;

public class AddChecklistItemCommandValidator : AbstractValidator<AddChecklistItemCommand>
{
    public AddChecklistItemCommandValidator() => RuleFor(x => x.Text).NotEmpty().MaximumLength(200);
}

public class AddChecklistItemCommandHandler(IApplicationDbContext db)
    : IRequestHandler<AddChecklistItemCommand, ChecklistItemResponse>
{
    public async Task<ChecklistItemResponse> Handle(AddChecklistItemCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableTaskAsync(request.TaskId, cancellationToken);

        if (await db.ChecklistItems.CountAsync(c => c.TaskId == request.TaskId, cancellationToken) >= ChecklistItem.MaxPerTask)
            throw new ConflictException($"A checklist can have at most {ChecklistItem.MaxPerTask} items.");

        var item = ChecklistItem.Create(request.TaskId, request.Text);
        db.ChecklistItems.Add(item);
        await db.SaveChangesAsync(cancellationToken);
        return new ChecklistItemResponse(item.Id, item.Text, item.IsDone);
    }
}

public record UpdateChecklistItemCommand(Guid TaskId, Guid ItemId, string Text, bool IsDone)
    : IRequest<ChecklistItemResponse>, IRequireTaskMember;

public class UpdateChecklistItemCommandValidator : AbstractValidator<UpdateChecklistItemCommand>
{
    public UpdateChecklistItemCommandValidator() => RuleFor(x => x.Text).NotEmpty().MaximumLength(200);
}

public class UpdateChecklistItemCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateChecklistItemCommand, ChecklistItemResponse>
{
    public async Task<ChecklistItemResponse> Handle(UpdateChecklistItemCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableTaskAsync(request.TaskId, cancellationToken);

        var item = await db.ChecklistItems.FirstOrDefaultAsync(
                c => c.Id == request.ItemId && c.TaskId == request.TaskId, cancellationToken)
            ?? throw new NotFoundException("Checklist item not found.");

        item.Update(request.Text, request.IsDone);
        await db.SaveChangesAsync(cancellationToken);
        return new ChecklistItemResponse(item.Id, item.Text, item.IsDone);
    }
}

public record DeleteChecklistItemCommand(Guid TaskId, Guid ItemId) : IRequest, IRequireTaskMember;

public class DeleteChecklistItemCommandHandler(IApplicationDbContext db) : IRequestHandler<DeleteChecklistItemCommand>
{
    public async Task Handle(DeleteChecklistItemCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableTaskAsync(request.TaskId, cancellationToken);

        var item = await db.ChecklistItems.FirstOrDefaultAsync(
                c => c.Id == request.ItemId && c.TaskId == request.TaskId, cancellationToken)
            ?? throw new NotFoundException("Checklist item not found.");

        db.ChecklistItems.Remove(item);
        await db.SaveChangesAsync(cancellationToken);
    }
}
