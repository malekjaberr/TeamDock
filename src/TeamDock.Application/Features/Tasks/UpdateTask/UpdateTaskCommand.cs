using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Tasks.CreateTask;
using TeamDock.Domain.Tasks;

namespace TeamDock.Application.Features.Tasks.UpdateTask;

public record UpdateTaskCommand(
    Guid TaskId,
    string Title,
    string? Description,
    TaskItemStatus Status,
    TaskItemPriority Priority,
    DateTime? DueDate)
    : IRequest<TaskResponse>, IRequireTaskMember;