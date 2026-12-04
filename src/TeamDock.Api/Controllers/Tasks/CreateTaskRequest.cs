using TeamDock.Domain.Tasks;

namespace TeamDock.Api.Controllers.Tasks;

public record CreateTaskRequest(
    string Title,
    string? Description,
    TaskItemPriority Priority,
    Guid? AssigneeUserId,
    DateTime? DueDate);