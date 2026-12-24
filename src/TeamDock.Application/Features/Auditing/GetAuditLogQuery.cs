using TeamDock.Domain.Auditing;

namespace TeamDock.Application.Features.Auditing;

public record GetAuditLogQuery(Guid WorkspaceId, string? EntityType, Guid? ActorUserId, int Page, int PageSize)
    : IRequest<PagedResult<AuditEntryResponse>>, IRequireWorkspaceOwner;

public record AuditEntryResponse(
    Guid Id,
    Guid? ActorUserId,
    string ActorDisplayName,
    string EntityType,
    string EntityId,
    string EntityName,
    string Action,
    IReadOnlyList<AuditChange> Changes,
    DateTime CreatedAt);

public class GetAuditLogQueryValidator : AbstractValidator<GetAuditLogQuery>
{
    public GetAuditLogQueryValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 50);
        RuleFor(x => x.EntityType).MaximumLength(50);
    }
}

public class GetAuditLogQueryHandler(IApplicationDbContext db, IIdentityService identityService)
    : IRequestHandler<GetAuditLogQuery, PagedResult<AuditEntryResponse>>
{
    public async Task<PagedResult<AuditEntryResponse>> Handle(GetAuditLogQuery request, CancellationToken cancellationToken)
    {
        var query = db.AuditEntries.AsNoTracking().Where(a => a.WorkspaceId == request.WorkspaceId);

        if (!string.IsNullOrWhiteSpace(request.EntityType))
            query = query.Where(a => a.EntityType == request.EntityType);
        if (request.ActorUserId.HasValue)
            query = query.Where(a => a.ActorUserId == request.ActorUserId.Value);

        var total = await query.CountAsync(cancellationToken);
        var entries = await query
            .OrderByDescending(a => a.CreatedAt).ThenByDescending(a => a.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(cancellationToken);

        var users = await identityService.GetUsersByIdsAsync(
            entries.Select(e => e.ActorUserId).OfType<Guid>(), cancellationToken);

        var items = entries
            .Select(e => new AuditEntryResponse(
                e.Id,
                e.ActorUserId,
                e.ActorUserId is { } id && users.TryGetValue(id, out var user) ? user.DisplayName : "System",
                e.EntityType, e.EntityId, e.EntityName, e.Action.ToString(), e.Changes, e.CreatedAt))
            .ToList();

        return new PagedResult<AuditEntryResponse>(items, request.Page, request.PageSize, total);
    }
}
