using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.UpdateTask;

/// Null leaves a field as it is, so two people editing different fields never undo each other.
/// An empty description clears it; the due date needs its own flag.
public record UpdateTaskCommand(
    Guid TaskId,
    string? Title,
    string? Description,
    TaskItemStatus? Status,
    TaskItemPriority? Priority,
    DateTime? DueDate,
    bool ClearDueDate)
    : IRequest<TaskResponse>, IRequireTaskMember;
