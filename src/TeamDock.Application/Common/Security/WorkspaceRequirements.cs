namespace TeamDock.Application.Common.Security;

public interface IWorkspaceRequest
{
    Guid WorkspaceId { get; }
}

public interface IRequireWorkspaceMember : IWorkspaceRequest { }
public interface IRequireWorkspaceOwner : IWorkspaceRequest { }

public interface IProjectRequest
{
    Guid ProjectId { get; }
}

public interface IRequireProjectMember : IProjectRequest { }

public interface IRequireProjectOwner : IProjectRequest { }


public interface ITaskRequest
{
    Guid TaskId { get; }
}
public interface IRequireTaskMember : ITaskRequest { }

public interface ICommentRequest
{
    Guid CommentId { get; }
}


public interface IRequireCommentMember : ICommentRequest { }