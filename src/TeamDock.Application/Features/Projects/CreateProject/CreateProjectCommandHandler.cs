using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;

namespace TeamDock.Application.Features.Projects.CreateProject;

public class CreateProjectCommandHandler : IRequestHandler<CreateProjectCommand, ProjectResponse>
{
    private readonly IApplicationDbContext _db;

    public CreateProjectCommandHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<ProjectResponse> Handle(
        CreateProjectCommand request,
        CancellationToken cancellationToken)
    {
        var workspace = await _db.Workspaces
            .FirstOrDefaultAsync(w => w.Id == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Workspace not found.");

        var project = workspace.CreateProject(
            request.Name, request.Description, request.Status, request.Deadline);

        _db.Projects.Add(project);
        await _db.SaveChangesAsync(cancellationToken);

        return new ProjectResponse(
            project.Id,
            project.WorkspaceId,
            project.Name,
            project.Description,
            project.Status.ToString(),
            project.Deadline,
            project.CreatedAt,
            project.IsArchived);
    }
}