using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Projects.CreateProject;

namespace TeamDock.Application.Features.Projects.UpdateProject;

public class UpdateProjectCommandHandler : IRequestHandler<UpdateProjectCommand, ProjectResponse>
{
    private readonly IApplicationDbContext _db;

    public UpdateProjectCommandHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<ProjectResponse> Handle(
        UpdateProjectCommand request,
        CancellationToken cancellationToken)
    {
        var project = await _db.Projects
            .FirstOrDefaultAsync(p => p.Id == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        project.Update(request.Name, request.Description, request.Status, request.Deadline);

        await _db.SaveChangesAsync(cancellationToken);

        return new ProjectResponse(
            project.Id, project.WorkspaceId, project.Name, project.Description,
            project.Status.ToString(), project.Deadline, project.CreatedAt, project.IsArchived);
    }
}