using TeamDock.Application.Features.Projects.CreateProject;

namespace TeamDock.Application.Features.Projects.UnarchiveProject;

public record UnarchiveProjectCommand(Guid ProjectId) : IRequest<ProjectResponse>, IRequireProjectOwner;

public class UnarchiveProjectCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UnarchiveProjectCommand, ProjectResponse>
{
    public async Task<ProjectResponse> Handle(UnarchiveProjectCommand request, CancellationToken cancellationToken)
    {
        var project = await db.Projects.FirstOrDefaultAsync(p => p.Id == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        var workspaceIsArchived = await db.Workspaces
            .Where(w => w.Id == project.WorkspaceId)
            .Select(w => w.IsArchived)
            .FirstAsync(cancellationToken);

        project.Unarchive(workspaceIsArchived);
        await db.SaveChangesAsync(cancellationToken);

        return new ProjectResponse(
            project.Id, project.WorkspaceId, project.Name, project.Description,
            project.Status.ToString(), project.Deadline, project.CreatedAt, project.IsArchived);
    }
}
