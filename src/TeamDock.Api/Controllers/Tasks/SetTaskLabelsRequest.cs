namespace TeamDock.Api.Controllers.Tasks;

public record SetTaskLabelsRequest(IReadOnlyList<Guid> LabelIds);
