using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Labels;

namespace TeamDock.Application.Features.Labels;

public record LabelResponse(Guid Id, string Name, string Color);

public record GetLabelsQuery(Guid WorkspaceId) : IRequest<IReadOnlyList<LabelResponse>>, IRequireWorkspaceMember;

public class GetLabelsQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetLabelsQuery, IReadOnlyList<LabelResponse>>
{
    public async Task<IReadOnlyList<LabelResponse>> Handle(GetLabelsQuery request, CancellationToken cancellationToken) =>
        await db.Labels.AsNoTracking()
            .Where(l => l.WorkspaceId == request.WorkspaceId)
            .OrderBy(l => l.Name)
            .Select(l => new LabelResponse(l.Id, l.Name, l.Color.ToString()))
            .ToListAsync(cancellationToken);
}

/// Creates a label, or updates it when an id is given.
public record SaveLabelCommand(Guid WorkspaceId, Guid? LabelId, string Name, LabelColor Color)
    : IRequest<LabelResponse>, IRequireWorkspaceMember;

public class SaveLabelCommandValidator : AbstractValidator<SaveLabelCommand>
{
    public SaveLabelCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(30);
        RuleFor(x => x.Color).IsInEnum();
    }
}

public class SaveLabelCommandHandler(IApplicationDbContext db) : IRequestHandler<SaveLabelCommand, LabelResponse>
{
    public async Task<LabelResponse> Handle(SaveLabelCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableWorkspaceAsync(request.WorkspaceId, cancellationToken);

        var labels = await db.Labels.Where(l => l.WorkspaceId == request.WorkspaceId).ToListAsync(cancellationToken);
        var name = request.Name.Trim();

        if (labels.Any(l => l.Id != request.LabelId && l.Name.Equals(name, StringComparison.OrdinalIgnoreCase)))
            throw new ConflictException("A label with this name already exists.");

        Label label;
        if (request.LabelId.HasValue)
        {
            label = labels.FirstOrDefault(l => l.Id == request.LabelId) ?? throw new NotFoundException("Label not found.");
            label.Update(name, request.Color);
        }
        else
        {
            if (labels.Count >= Label.MaxPerWorkspace)
                throw new ConflictException($"A workspace can have at most {Label.MaxPerWorkspace} labels.");
            label = Label.Create(request.WorkspaceId, name, request.Color);
            db.Labels.Add(label);
        }

        await db.SaveChangesAsync(cancellationToken);
        return new LabelResponse(label.Id, label.Name, label.Color.ToString());
    }
}

// Owner only: deleting a label removes it from every task at once.
public record DeleteLabelCommand(Guid WorkspaceId, Guid LabelId) : IRequest, IRequireWorkspaceOwner;

public class DeleteLabelCommandHandler(IApplicationDbContext db) : IRequestHandler<DeleteLabelCommand>
{
    public async Task Handle(DeleteLabelCommand request, CancellationToken cancellationToken)
    {
        await db.GetWritableWorkspaceAsync(request.WorkspaceId, cancellationToken);

        var label = await db.Labels.FirstOrDefaultAsync(
                l => l.Id == request.LabelId && l.WorkspaceId == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Label not found.");

        db.Labels.Remove(label);
        await db.SaveChangesAsync(cancellationToken);
    }
}

public record SetTaskLabelsCommand(Guid TaskId, IReadOnlyList<Guid> LabelIds) : IRequest<TaskResponse>, IRequireTaskMember;

public class SetTaskLabelsCommandValidator : AbstractValidator<SetTaskLabelsCommand>
{
    public SetTaskLabelsCommandValidator()
    {
        RuleFor(x => x.LabelIds).NotNull();
        RuleFor(x => x.LabelIds.Count).LessThanOrEqualTo(10)
            .WithName("LabelIds").WithMessage("A task can have at most 10 labels.")
            .When(x => x.LabelIds is not null);
    }
}

public class SetTaskLabelsCommandHandler(IApplicationDbContext db) : IRequestHandler<SetTaskLabelsCommand, TaskResponse>
{
    public async Task<TaskResponse> Handle(SetTaskLabelsCommand request, CancellationToken cancellationToken)
    {
        var (task, project) = await db.GetWritableTaskAsync(request.TaskId, cancellationToken);
        var wanted = request.LabelIds.Distinct().ToList();

        // Labels of another workspace are treated as unknown.
        var known = await db.Labels.CountAsync(
            l => l.WorkspaceId == project.WorkspaceId && wanted.Contains(l.Id), cancellationToken);
        if (known != wanted.Count)
            throw new BadRequestException("One of the labels does not exist in this workspace.");

        var current = await db.TaskLabels.Where(x => x.TaskId == task.Id).ToListAsync(cancellationToken);
        db.TaskLabels.RemoveRange(current.Where(x => !wanted.Contains(x.LabelId)));
        db.TaskLabels.AddRange(wanted
            .Where(id => current.All(x => x.LabelId != id))
            .Select(id => TaskLabel.Create(task.Id, id)));

        await db.SaveChangesAsync(cancellationToken);
        return await db.GetTaskResponseAsync(task.Id, cancellationToken);
    }
}
