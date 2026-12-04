using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Tasks.CreateTask;

public class CreateTaskCommandHandler : IRequestHandler<CreateTaskCommand, TaskResponse>
{
    private readonly IApplicationDbContext _db;

    public CreateTaskCommandHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<TaskResponse> Handle(
        CreateTaskCommand request,
        CancellationToken cancellationToken)
    {
        var project = await _db.Projects
            .FirstOrDefaultAsync(p => p.Id == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        var workspaceIsArchived = await _db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == project.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        if (request.AssigneeUserId.HasValue)
        {
            var assigneeIsMember = await _db.WorkspaceMemberships
                .AsNoTracking()
                .AnyAsync(
                    m => m.WorkspaceId == project.WorkspaceId
                         && m.UserId == request.AssigneeUserId.Value,
                    cancellationToken);

            if (!assigneeIsMember)
                throw new BadRequestException("Assignee must be a member of the workspace.");
        }

        var task = project.CreateTask(
            request.Title,
            request.Description,
            request.Priority,
            request.AssigneeUserId,
            request.DueDate,
            workspaceIsArchived);

        _db.Tasks.Add(task);
        await _db.SaveChangesAsync(cancellationToken);

        return new TaskResponse(
            task.Id, task.ProjectId, task.Title, task.Description,
            task.Status.ToString(), task.Priority.ToString(),
            task.AssigneeUserId, task.CreatedAt, task.DueDate);
    }
}