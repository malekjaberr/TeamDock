using TeamDock.Domain.Common;

namespace TeamDock.Domain.Tasks;

/// The plan of one task: a tree of steps that must be finished in strict order.
/// A step can be completed only when all its sub-steps are done, and everything
/// before it (its earlier siblings and those of its ancestors) is done.
public class TaskPlan
{
    public const int MaxSteps = 100;
    public const int MaxDepth = 5;

    private readonly TaskItem _task;
    private readonly List<PlanStep> _steps;

    /// <param name="steps">Every step of the task; a partial list would defeat the order rules.</param>
    public TaskPlan(TaskItem task, IEnumerable<PlanStep> steps)
    {
        _task = task;
        _steps = steps.ToList();
    }

    public bool IsComplete => _steps.All(s => s.IsDone);

    public IEnumerable<PlanStep> ChildrenOf(Guid? parentId) =>
        _steps.Where(s => s.ParentStepId == parentId).OrderBy(s => s.Position);

    public bool CanComplete(PlanStep step) =>
        !step.IsDone
        && ChildrenOf(step.Id).All(c => c.IsDone)
        && PathToRoot(step).All(node => SiblingsBefore(node).All(s => s.IsDone));

    public bool CanReopen(PlanStep step) =>
        step.IsDone
        && !PathToRoot(step).Skip(1).Any(ancestor => ancestor.IsDone)
        && PathToRoot(step).All(node => SiblingsAfter(node).All(s => !HasDoneWork(s)));

    public PlanStep Add(Guid? parentStepId, string title)
    {
        EnsureTaskIsOpen();

        if (_steps.Count >= MaxSteps)
            throw new DomainException($"A roadmap can have at most {MaxSteps} steps.");

        if (parentStepId.HasValue)
        {
            var parent = Find(parentStepId.Value);
            if (parent.IsDone)
                throw new DomainException("A completed step cannot receive new sub-steps. Reopen it first.");
            if (PathToRoot(parent).Count() >= MaxDepth)
                throw new DomainException($"A roadmap can be at most {MaxDepth} levels deep.");
        }

        var siblings = ChildrenOf(parentStepId).ToList();
        var position = siblings.Count == 0 ? 1 : siblings[^1].Position + 1;
        var step = PlanStep.Create(_task.Id, parentStepId, title, position);

        _steps.Add(step);
        _task.TouchPlan();
        return step;
    }

    public void Rename(Guid stepId, string title)
    {
        EnsureTaskIsOpen();
        Find(stepId).Rename(title);
        _task.TouchPlan();
    }

    public void Complete(Guid stepId, Guid userId)
    {
        EnsureTaskIsOpen();
        var step = Find(stepId);

        if (step.IsDone)
            throw new DomainException("This step is already completed.");
        if (ChildrenOf(step.Id).Any(c => !c.IsDone))
            throw new DomainException("Complete all sub-steps first.");
        if (!CanComplete(step))
            throw new DomainException("Complete the previous steps first.");

        step.Complete(userId);
        _task.TouchPlan();
    }

    public void Reopen(Guid stepId)
    {
        EnsureTaskIsOpen();
        var step = Find(stepId);

        if (!step.IsDone)
            throw new DomainException("This step is not completed.");
        if (!CanReopen(step))
            throw new DomainException("Reopen the steps that come after this one first.");

        step.Reopen();
        _task.TouchPlan();
    }

    /// Swaps a step with its neighbour. Started work keeps its place, or the order would be broken.
    public void Move(Guid stepId, bool up)
    {
        EnsureTaskIsOpen();
        var step = Find(stepId);
        var neighbour = up ? SiblingsBefore(step).LastOrDefault() : SiblingsAfter(step).FirstOrDefault();

        if (neighbour is null)
            throw new DomainException(up ? "This step is already first." : "This step is already last.");
        if (HasDoneWork(step) || HasDoneWork(neighbour))
            throw new DomainException("Steps with completed work cannot be reordered.");

        var position = step.Position;
        step.MoveTo(neighbour.Position);
        neighbour.MoveTo(position);
        _task.TouchPlan();
    }

    /// Returns the step and everything under it, so the caller can delete them.
    public IReadOnlyList<PlanStep> Remove(Guid stepId)
    {
        EnsureTaskIsOpen();
        var step = Find(stepId);

        if (HasDoneWork(step))
            throw new DomainException("Steps with completed work cannot be deleted. Reopen them first.");

        var removed = Subtree(step).ToList();
        _steps.RemoveAll(removed.Contains);
        _task.TouchPlan();
        return removed;
    }

    private void EnsureTaskIsOpen()
    {
        if (_task.Status == TaskItemStatus.Done)
            throw new DomainException("The task is done. Reopen it to change its roadmap.");
    }

    private PlanStep Find(Guid id) =>
        _steps.FirstOrDefault(s => s.Id == id) ?? throw new DomainException("The step does not belong to this plan.");

    private IEnumerable<PlanStep> SiblingsBefore(PlanStep step) =>
        ChildrenOf(step.ParentStepId).Where(s => s.Position < step.Position);

    private IEnumerable<PlanStep> SiblingsAfter(PlanStep step) =>
        ChildrenOf(step.ParentStepId).Where(s => s.Position > step.Position);

    private IEnumerable<PlanStep> PathToRoot(PlanStep step)
    {
        for (var node = step; node is not null; node = _steps.FirstOrDefault(s => s.Id == node.ParentStepId))
            yield return node;
    }

    private IEnumerable<PlanStep> Subtree(PlanStep step) =>
        ChildrenOf(step.Id).SelectMany(Subtree).Prepend(step);

    private bool HasDoneWork(PlanStep step) => Subtree(step).Any(s => s.IsDone);
}
