using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Labels;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.CreateTask;

public record CreateTaskCommand(
    Guid ProjectId,
    string Title,
    string? Description,
    TaskItemPriority Priority,
    Guid? AssigneeUserId,
    DateTime? DueDate)
    : IRequest<TaskResponse>, IRequireProjectMember;

public record TaskResponse(
    Guid Id,
    Guid ProjectId,
    string Title,
    string? Description,
    string Status,
    string Priority,
    Guid? AssigneeUserId,
    DateTime CreatedAt,
    DateTime? DueDate,
    IReadOnlyList<LabelResponse> Labels,
    int PlanDone,
    int PlanTotal,
    int ChecklistDone,
    int ChecklistTotal,
    int CommentCount);