using TeamDock.Domain.Tasks;

namespace TeamDock.Api.Controllers.Tasks;

public record PatchTaskRequest(
    string? Title = null,
    string? Description = null,
    TaskItemStatus? Status = null,
    TaskItemPriority? Priority = null,
    DateTime? DueDate = null,
    bool ClearDueDate = false);
