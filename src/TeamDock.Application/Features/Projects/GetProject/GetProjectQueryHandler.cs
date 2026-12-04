using MediatR;
using Microsoft.EntityFrameworkCore;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Application.Features.Projects.CreateProject;

namespace TeamDock.Application.Features.Projects.GetProject;

public class GetProjectQueryHandler : IRequestHandler<GetProjectQuery, ProjectResponse>
{
    private readonly IApplicationDbContext _db;

    public GetProjectQueryHandler(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<ProjectResponse> Handle(
        GetProjectQuery request,
        CancellationToken cancellationToken)
    {
        var p = await _db.Projects
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == request.ProjectId, cancellationToken)
            ?? throw new NotFoundException("Project not found.");

        return new ProjectResponse(
            p.Id, p.WorkspaceId, p.Name, p.Description,
            p.Status.ToString(), p.Deadline, p.CreatedAt, p.IsArchived);
    }
}