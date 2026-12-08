namespace TeamDock.Api.Controllers.Workspaces;

public record AddWorkspaceMemberRequest(string? Email, Guid? UserId);