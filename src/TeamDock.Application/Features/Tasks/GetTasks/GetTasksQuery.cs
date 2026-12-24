using MediatR;
using TeamDock.Application.Common.Models;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.GetTasks;

public enum TaskSortBy
{
    CreatedAt = 1,
    DueDate = 2,
    Priority = 3
}

public record GetTasksQuery(
    Guid ProjectId,
    TaskItemStatus? Status,
    TaskItemPriority? Priority,
    Guid? AssigneeUserId,
    Guid? LabelId,
    string? Search,
    TaskSortBy SortBy,
    bool Descending,
    int Page,
    int PageSize)
    : IRequest<PagedResult<TaskResponse>>, IRequireProjectMember;