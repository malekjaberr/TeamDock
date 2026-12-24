using MediatR;
using TeamDock.Application.Common.Models;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.GetMyTasks;

public enum MyTasksDue
{
    Overdue = 1,
    ThisWeek = 2
}

// No IRequire* marker: the query targets no specific workspace.
// Identity comes from ICurrentUser, and membership is part of the query itself.
public record GetMyTasksQuery(
    TaskItemStatus? Status,
    TaskItemPriority? Priority,
    Guid? WorkspaceId,
    string? Search,
    MyTasksDue? Due,
    bool IncludeCompleted,
    bool IncludeArchived,
    int Page,
    int PageSize) : IRequest<PagedResult<MyTaskResponse>>;

public record MyTaskResponse(
    Guid Id,
    Guid ProjectId,
    string ProjectName,
    Guid WorkspaceId,
    string WorkspaceName,
    string Title,
    string Status,
    string Priority,
    DateTime? DueDate,
    DateTime CreatedAt,
    bool IsFrozen,
    int PlanDone,
    int PlanTotal,
    int CommentCount);