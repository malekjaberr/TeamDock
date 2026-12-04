using MediatR;
using TeamDock.Application.Common.Security;
using TeamDock.Application.Features.Tasks.CreateTask;

namespace TeamDock.Application.Features.Tasks.GetTask;

public record GetTaskQuery(Guid TaskId)
    : IRequest<TaskResponse>, IRequireTaskMember;