using TeamDock.Domain.Tasks;

namespace TeamDock.Api.Controllers.Tasks;

public record UpdateTaskRequest(
    string Title,
    string? Description,
    TaskItemStatus Status,
    TaskItemPriority Priority,
    DateTime? DueDate);