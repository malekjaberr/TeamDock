using TeamDock.Domain.Notifications;

namespace TeamDock.Application.Features.Notifications;

// No IRequire* markers here: every query is limited to the caller's own rows.

public record NotificationResponse(
    Guid Id, string Type, string Message, Guid WorkspaceId, Guid? ProjectId, Guid? TaskId,
    DateTime CreatedAt, bool IsRead);

public record GetNotificationsQuery(bool UnreadOnly, int Page, int PageSize)
    : IRequest<PagedResult<NotificationResponse>>;

public record GetUnreadCountQuery : IRequest<UnreadCountResponse>;

public record UnreadCountResponse(int Count);

public class GetNotificationsQueryValidator : AbstractValidator<GetNotificationsQuery>
{
    public GetNotificationsQueryValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 50);
    }
}

internal static class NotificationQueries
{
    /// Hides content of workspaces the user no longer belongs to.
    public static IQueryable<Notification> VisibleNotifications(this IApplicationDbContext db, Guid userId) =>
        db.Notifications.Where(n =>
            n.UserId == userId
            && (n.Type == NotificationType.WorkspaceMembership
                || db.WorkspaceMemberships.Any(m => m.WorkspaceId == n.WorkspaceId && m.UserId == userId)));
}

public class GetNotificationsQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<GetNotificationsQuery, PagedResult<NotificationResponse>>
{
    public async Task<PagedResult<NotificationResponse>> Handle(
        GetNotificationsQuery request, CancellationToken cancellationToken)
    {
        var query = db.VisibleNotifications(currentUser.RequireUserId()).AsNoTracking();
        if (request.UnreadOnly)
            query = query.Where(n => n.ReadAt == null);

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(n => new NotificationResponse(
                n.Id, n.Type.ToString(), n.Message, n.WorkspaceId, n.ProjectId, n.TaskId,
                n.CreatedAt, n.ReadAt != null))
            .ToListAsync(cancellationToken);

        return new PagedResult<NotificationResponse>(items, request.Page, request.PageSize, total);
    }
}

public class GetUnreadCountQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<GetUnreadCountQuery, UnreadCountResponse>
{
    public async Task<UnreadCountResponse> Handle(GetUnreadCountQuery request, CancellationToken cancellationToken) =>
        new(await db.VisibleNotifications(currentUser.RequireUserId())
            .CountAsync(n => n.ReadAt == null, cancellationToken));
}

/// Marks one notification as read, or all of them when no id is given.
public record MarkNotificationsReadCommand(Guid? NotificationId) : IRequest;

public class MarkNotificationsReadCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<MarkNotificationsReadCommand>
{
    public async Task Handle(MarkNotificationsReadCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var now = DateTime.UtcNow;

        await db.Notifications
            .Where(n => n.UserId == me && n.ReadAt == null
                        && (request.NotificationId == null || n.Id == request.NotificationId))
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.ReadAt, now), cancellationToken);
    }
}

public record NotificationPreferenceResponse(NotificationType Type, bool InApp, bool Email);

public record GetNotificationPreferencesQuery : IRequest<IReadOnlyList<NotificationPreferenceResponse>>;

public class GetNotificationPreferencesQueryHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<GetNotificationPreferencesQuery, IReadOnlyList<NotificationPreferenceResponse>>
{
    public async Task<IReadOnlyList<NotificationPreferenceResponse>> Handle(
        GetNotificationPreferencesQuery request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var saved = await db.NotificationPreferences
            .AsNoTracking()
            .Where(p => p.UserId == me)
            .ToDictionaryAsync(p => p.Type, cancellationToken);

        return Enum.GetValues<NotificationType>()
            .Select(type => saved.TryGetValue(type, out var p)
                ? new NotificationPreferenceResponse(type, p.InApp, p.Email)
                : new NotificationPreferenceResponse(
                    type, NotificationPreference.DefaultInApp, NotificationPreference.DefaultEmail))
            .ToList();
    }
}

public record UpdateNotificationPreferencesCommand(IReadOnlyList<NotificationPreferenceResponse> Preferences) : IRequest;

public class UpdateNotificationPreferencesCommandValidator : AbstractValidator<UpdateNotificationPreferencesCommand>
{
    public UpdateNotificationPreferencesCommandValidator()
    {
        RuleFor(x => x.Preferences).NotEmpty();
        RuleForEach(x => x.Preferences).ChildRules(p => p.RuleFor(x => x.Type).IsInEnum());
        RuleFor(x => x.Preferences)
            .Must(list => list.Select(p => p.Type).Distinct().Count() == list.Count)
            .WithMessage("Each notification type can appear only once.")
            .When(x => x.Preferences is not null);
    }
}

public class UpdateNotificationPreferencesCommandHandler(IApplicationDbContext db, ICurrentUser currentUser)
    : IRequestHandler<UpdateNotificationPreferencesCommand>
{
    public async Task Handle(UpdateNotificationPreferencesCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var saved = await db.NotificationPreferences
            .Where(p => p.UserId == me)
            .ToDictionaryAsync(p => p.Type, cancellationToken);

        foreach (var p in request.Preferences)
        {
            if (saved.TryGetValue(p.Type, out var existing))
                existing.Update(p.InApp, p.Email);
            else
                db.NotificationPreferences.Add(NotificationPreference.Create(me, p.Type, p.InApp, p.Email));
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
