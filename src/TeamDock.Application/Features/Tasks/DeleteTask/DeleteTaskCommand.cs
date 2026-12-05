using MediatR;
using TeamDock.Application.Common.Security;

namespace TeamDock.Application.Features.Tasks.DeleteTask;

public record DeleteTaskCommand(Guid TaskId) : IRequest, IRequireTaskMember;