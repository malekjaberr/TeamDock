namespace TeamDock.Application.Common.Security;

public interface IWorkspaceRequest
{
    Guid WorkspaceId { get; }
}

public interface IRequireWorkspaceMember : IWorkspaceRequest { }
public interface IRequireWorkspaceOwner : IWorkspaceRequest { }