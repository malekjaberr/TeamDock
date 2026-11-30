using MediatR;

namespace TeamDock.Application.Features.Workspaces.CreateWorkspace;

public record CreateWorkspaceCommand(string Name, string? Description)
    : IRequest<WorkspaceResponse>;

public record WorkspaceResponse(
    Guid Id,
    string Name,
    string? Description,
    DateTime CreatedAt,
    bool IsArchived,
    string Role);