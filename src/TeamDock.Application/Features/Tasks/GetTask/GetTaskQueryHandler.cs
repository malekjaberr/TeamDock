using TeamDock.Application.Features.Tasks.CreateTask;

namespace TeamDock.Application.Features.Tasks.GetTask;

public class GetTaskQueryHandler(IApplicationDbContext db) : IRequestHandler<GetTaskQuery, TaskResponse>
{
    public Task<TaskResponse> Handle(GetTaskQuery request, CancellationToken cancellationToken) =>
        db.GetTaskResponseAsync(request.TaskId, cancellationToken);
}
