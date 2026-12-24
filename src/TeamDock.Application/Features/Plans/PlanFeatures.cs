using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Plans;

/// CanComplete and CanReopen come from the domain rules, so the UI never has to repeat them.
public record PlanStepResponse(
    Guid Id,
    string Title,
    bool IsDone,
    DateTime? CompletedAt,
    bool CanComplete,
    bool CanReopen,
    IReadOnlyList<PlanStepResponse> Steps);

public record PlanResponse(int Done, int Total, IReadOnlyList<PlanStepResponse> Steps);

internal static class PlanLoader
{
    public static async Task<(TaskItem Task, TaskPlan Plan)> GetWritablePlanAsync(
        this IApplicationDbContext db, Guid taskId, CancellationToken cancellationToken)
    {
        var (task, _) = await db.GetWritableTaskAsync(taskId, cancellationToken);
        var steps = await db.PlanSteps.Where(s => s.TaskId == taskId).ToListAsync(cancellationToken);
        return (task, new TaskPlan(task, steps));
    }

    public static async Task<PlanResponse> GetPlanResponseAsync(
        this IApplicationDbContext db, Guid taskId, CancellationToken cancellationToken)
    {
        var task = await db.Tasks.AsNoTracking().FirstOrDefaultAsync(t => t.Id == taskId, cancellationToken)
            ?? throw new NotFoundException("Task not found.");
        var steps = await db.PlanSteps.AsNoTracking().Where(s => s.TaskId == taskId).ToListAsync(cancellationToken);
        return ToResponse(task, steps);
    }

    public static PlanResponse ToResponse(TaskItem task, IReadOnlyCollection<PlanStep> steps)
    {
        var plan = new TaskPlan(task, steps);
        var open = task.Status != TaskItemStatus.Done;

        IReadOnlyList<PlanStepResponse> Children(Guid? parentId) => plan.ChildrenOf(parentId)
            .Select(s => new PlanStepResponse(
                s.Id, s.Title, s.IsDone, s.CompletedAt,
                open && plan.CanComplete(s), open && plan.CanReopen(s), Children(s.Id)))
            .ToList();

        return new PlanResponse(steps.Count(s => s.IsDone), steps.Count, Children(null));
    }
}

public record GetPlanQuery(Guid TaskId) : IRequest<PlanResponse>, IRequireTaskMember;

public class GetPlanQueryHandler(IApplicationDbContext db) : IRequestHandler<GetPlanQuery, PlanResponse>
{
    public Task<PlanResponse> Handle(GetPlanQuery request, CancellationToken cancellationToken) =>
        db.GetPlanResponseAsync(request.TaskId, cancellationToken);
}

public record AddPlanStepCommand(Guid TaskId, Guid? ParentStepId, string Title) : IRequest<PlanResponse>, IRequireTaskMember;

public class AddPlanStepCommandValidator : AbstractValidator<AddPlanStepCommand>
{
    public AddPlanStepCommandValidator() => RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
}

public class AddPlanStepCommandHandler(IApplicationDbContext db) : IRequestHandler<AddPlanStepCommand, PlanResponse>
{
    public async Task<PlanResponse> Handle(AddPlanStepCommand request, CancellationToken cancellationToken)
    {
        var (task, plan) = await db.GetWritablePlanAsync(request.TaskId, cancellationToken);
        db.PlanSteps.Add(plan.Add(request.ParentStepId, request.Title));
        await db.SaveChangesAsync(cancellationToken);
        return await db.GetPlanResponseAsync(task.Id, cancellationToken);
    }
}

public record RenamePlanStepCommand(Guid TaskId, Guid StepId, string Title) : IRequest<PlanResponse>, IRequireTaskMember;

public class RenamePlanStepCommandValidator : AbstractValidator<RenamePlanStepCommand>
{
    public RenamePlanStepCommandValidator() => RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
}

public class RenamePlanStepCommandHandler(IApplicationDbContext db) : IRequestHandler<RenamePlanStepCommand, PlanResponse>
{
    public async Task<PlanResponse> Handle(RenamePlanStepCommand request, CancellationToken cancellationToken)
    {
        var (task, plan) = await db.GetWritablePlanAsync(request.TaskId, cancellationToken);
        plan.Rename(request.StepId, request.Title);
        await db.SaveChangesAsync(cancellationToken);
        return await db.GetPlanResponseAsync(task.Id, cancellationToken);
    }
}

public record SetPlanStepDoneCommand(Guid TaskId, Guid StepId, bool IsDone) : IRequest<PlanResponse>, IRequireTaskMember;

public class SetPlanStepDoneCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<SetPlanStepDoneCommand, PlanResponse>
{
    public async Task<PlanResponse> Handle(SetPlanStepDoneCommand request, CancellationToken cancellationToken)
    {
        var (task, plan) = await db.GetWritablePlanAsync(request.TaskId, cancellationToken);

        if (request.IsDone)
            plan.Complete(request.StepId, currentUser.RequireUserId());
        else
            plan.Reopen(request.StepId);

        await db.SaveChangesAsync(cancellationToken);
        return await db.GetPlanResponseAsync(task.Id, cancellationToken);
    }
}

public record MovePlanStepCommand(Guid TaskId, Guid StepId, bool Up) : IRequest<PlanResponse>, IRequireTaskMember;

public class MovePlanStepCommandHandler(IApplicationDbContext db) : IRequestHandler<MovePlanStepCommand, PlanResponse>
{
    public async Task<PlanResponse> Handle(MovePlanStepCommand request, CancellationToken cancellationToken)
    {
        var (task, plan) = await db.GetWritablePlanAsync(request.TaskId, cancellationToken);
        plan.Move(request.StepId, request.Up);
        await db.SaveChangesAsync(cancellationToken);
        return await db.GetPlanResponseAsync(task.Id, cancellationToken);
    }
}

public record DeletePlanStepCommand(Guid TaskId, Guid StepId) : IRequest<PlanResponse>, IRequireTaskMember;

public class DeletePlanStepCommandHandler(IApplicationDbContext db) : IRequestHandler<DeletePlanStepCommand, PlanResponse>
{
    public async Task<PlanResponse> Handle(DeletePlanStepCommand request, CancellationToken cancellationToken)
    {
        var (task, plan) = await db.GetWritablePlanAsync(request.TaskId, cancellationToken);
        db.PlanSteps.RemoveRange(plan.Remove(request.StepId));
        await db.SaveChangesAsync(cancellationToken);
        return await db.GetPlanResponseAsync(task.Id, cancellationToken);
    }
}
