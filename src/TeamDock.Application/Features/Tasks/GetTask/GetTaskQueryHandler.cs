using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Tasks.CreateTask;

namespace TeamDock.Application.Features.Tasks.GetTask;

public class GetTaskQueryHandler : IRequestHandler<GetTaskQuery, TaskResponse>
{
    private readonly IApplicationDbContext _db;

    public GetTaskQueryHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<TaskResponse> Handle(
        GetTaskQuery request,
        CancellationToken cancellationToken)
    {
        var t = await _db.Tasks
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == request.TaskId, cancellationToken)
            ?? throw new NotFoundException("Task not found.");

        return new TaskResponse(
            t.Id, t.ProjectId, t.Title, t.Description,
            t.Status.ToString(), t.Priority.ToString(),
            t.AssigneeUserId, t.CreatedAt, t.DueDate);
    }
}