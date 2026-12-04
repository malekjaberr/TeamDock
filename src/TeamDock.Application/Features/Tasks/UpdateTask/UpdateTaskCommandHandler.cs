using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Tasks.CreateTask;

namespace TeamDock.Application.Features.Tasks.UpdateTask;

public class UpdateTaskCommandHandler : IRequestHandler<UpdateTaskCommand, TaskResponse>
{
    private readonly IApplicationDbContext _db;

    public UpdateTaskCommandHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<TaskResponse> Handle(
        UpdateTaskCommand request,
        CancellationToken cancellationToken)
    {
        var task = await _db.Tasks
            .FirstOrDefaultAsync(t => t.Id == request.TaskId, cancellationToken)
            ?? throw new NotFoundException("Task not found.");

        var project = await _db.Projects
            .AsNoTracking()
            .FirstAsync(p => p.Id == task.ProjectId, cancellationToken);

        var workspaceIsArchived = await _db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == project.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        project.EnsureTasksCanBeModified(workspaceIsArchived);

        task.Update(request.Title, request.Description, request.Status,
                    request.Priority, request.DueDate);

        await _db.SaveChangesAsync(cancellationToken);

        return new TaskResponse(
            task.Id, task.ProjectId, task.Title, task.Description,
            task.Status.ToString(), task.Priority.ToString(),
            task.AssigneeUserId, task.CreatedAt, task.DueDate);
    }
}