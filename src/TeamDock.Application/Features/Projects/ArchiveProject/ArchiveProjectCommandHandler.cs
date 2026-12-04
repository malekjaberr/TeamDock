using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Projects.CreateProject;

namespace TeamDock.Application.Features.Projects.ArchiveProject;

public class ArchiveProjectCommandHandler : IRequestHandler<ArchiveProjectCommand, ProjectResponse>
{
    private readonly IApplicationDbContext _db;

    public ArchiveProjectCommandHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<ProjectResponse> Handle(
        ArchiveProjectCommand request,
        CancellationToken cancellationToken)
    {
        var project = await _db.Projects
            .FirstOrDefaultAsync(p => p.Id == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        project.Archive();

        await _db.SaveChangesAsync(cancellationToken);

        return new ProjectResponse(
            project.Id, project.WorkspaceId, project.Name, project.Description,
            project.Status.ToString(), project.Deadline, project.CreatedAt, project.IsArchived);
    }
}