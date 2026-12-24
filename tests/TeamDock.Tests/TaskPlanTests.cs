using TeamDock.Domain.Common;
using TeamDock.Domain.Tasks;

namespace TeamDock.Tests;

public class TaskPlanTests
{
    private readonly TaskItem _task = TaskItem.Create(
        Guid.NewGuid(), "Release", null, TaskItemPriority.Medium, null, null, Guid.NewGuid());
    private readonly TaskPlan _plan;
    private readonly Guid _me = Guid.NewGuid();

    public TaskPlanTests() => _plan = new TaskPlan(_task, []);

    [Fact]
    public void Steps_open_in_strict_order()
    {
        var a = _plan.Add(null, "A");
        var a1 = _plan.Add(a.Id, "A1");
        var a2 = _plan.Add(a.Id, "A2");
        var b = _plan.Add(null, "B");
        var b1 = _plan.Add(b.Id, "B1");

        foreach (var locked in new[] { a, a2, b, b1 })
            Assert.Throws<DomainException>(() => _plan.Complete(locked.Id, _me));

        foreach (var step in new[] { a1, a2, a, b1, b })
        {
            Assert.True(_plan.CanComplete(step));
            _plan.Complete(step.Id, _me);
        }
        Assert.True(_plan.IsComplete);
    }

    [Fact]
    public void Steps_reopen_backwards_only()
    {
        var a = _plan.Add(null, "A");
        var b = _plan.Add(null, "B");
        _plan.Complete(a.Id, _me);
        _plan.Complete(b.Id, _me);

        Assert.Throws<DomainException>(() => _plan.Reopen(a.Id));
        _plan.Reopen(b.Id);
        _plan.Reopen(a.Id);
        Assert.False(a.IsDone || b.IsDone);
    }

    [Fact]
    public void Finished_work_cannot_be_moved_deleted_or_extended()
    {
        var a = _plan.Add(null, "A");
        var b = _plan.Add(null, "B");
        _plan.Complete(a.Id, _me);

        Assert.Throws<DomainException>(() => _plan.Move(b.Id, up: true));
        Assert.Throws<DomainException>(() => _plan.Remove(a.Id));
        Assert.Throws<DomainException>(() => _plan.Add(a.Id, "A1"));
    }

    [Fact]
    public void Removing_a_step_removes_everything_under_it()
    {
        var a = _plan.Add(null, "A");
        var a1 = _plan.Add(a.Id, "A1");
        _plan.Add(a1.Id, "A1a");

        Assert.Equal(3, _plan.Remove(a.Id).Count);
    }

    [Fact]
    public void Limits_are_exact()
    {
        Guid? parent = null;
        for (var i = 0; i < TaskPlan.MaxDepth; i++)
            parent = _plan.Add(parent, "level").Id;
        Assert.Throws<DomainException>(() => _plan.Add(parent, "too deep"));

        for (var i = TaskPlan.MaxDepth; i < TaskPlan.MaxSteps; i++)
            _plan.Add(null, "step");
        Assert.Throws<DomainException>(() => _plan.Add(null, "one too many"));
    }

    [Fact]
    public void A_status_change_collides_with_a_parallel_plan_change()
    {
        var before = _task.PlanVersion;
        _task.Update("New title", null, TaskItemStatus.Todo, TaskItemPriority.High, null);
        Assert.Equal(before, _task.PlanVersion);

        _task.Update("New title", null, TaskItemStatus.Done, TaskItemPriority.High, null);
        Assert.NotEqual(before, _task.PlanVersion);
        Assert.Throws<DomainException>(() => _plan.Add(null, "late"));
    }
}
