using MediatR;
using TeamDock.Application.Common.Security;

namespace TeamDock.Application.Features.Projects.GetProjectSummary;

public record GetProjectSummaryQuery(Guid ProjectId)
    : IRequest<ProjectSummaryResponse>, IRequireProjectMember;

public record ProjectSummaryResponse(
    int TotalTasks,
    int Todo,
    int InProgress,
    int Done,
    int CompletionPercent,
    int Overdue,
    int DueSoon,
    int UnassignedOpen);