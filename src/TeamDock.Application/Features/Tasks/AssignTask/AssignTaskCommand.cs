using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Tasks.CreateTask;

namespace TeamDock.Application.Features.Tasks.AssignTask;

public record AssignTaskCommand(Guid TaskId, Guid? AssigneeUserId)
    : IRequest<TaskResponse>, IRequireTaskMember;