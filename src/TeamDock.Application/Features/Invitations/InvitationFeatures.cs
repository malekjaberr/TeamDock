using TeamDock.Domain.Notifications;
using TeamDock.Domain.Workspaces;

namespace TeamDock.Application.Features.Invitations;

/// Never says whether the email belongs to a registered account.
/// Link is returned only once, to the owner who created the invitation.
public record InvitationResponse(Guid Id, string Email, DateTime CreatedAt, DateTime ExpiresAt, bool IsExpired, string? Link);

public record InviteMemberCommand(Guid WorkspaceId, string? Email, Guid? UserId)
    : IRequest<InvitationResponse>, IRequireWorkspaceOwner;

public class InviteMemberCommandValidator : AbstractValidator<InviteMemberCommand>
{
    public InviteMemberCommandValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Provide an email or choose a person.")
            .When(x => x.UserId is null);
        RuleFor(x => x.Email)
            .EmailAddress()
            .MaximumLength(256)
            .When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.UserId)
            .Null().WithMessage("Provide either an email or a person, not both.")
            .When(x => !string.IsNullOrWhiteSpace(x.Email));
    }
}

public class InviteMemberCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService,
    INotifier notifier, IEmailQueue emailQueue, IAppLinks links)
    : IRequestHandler<InviteMemberCommand, InvitationResponse>
{
    private const int MaxPending = 50;

    /// Withdrawn invitations count too: each one may have sent an email to a stranger.
    private const int MaxPerDay = 30;

    public async Task<InvitationResponse> Handle(InviteMemberCommand request, CancellationToken cancellationToken)
    {
        var me = currentUser.RequireUserId();
        var workspace = await db.GetWritableWorkspaceAsync(request.WorkspaceId, cancellationToken);

        var target = request.UserId.HasValue
            ? await FindSharedUserAsync(request.UserId.Value, me, cancellationToken)
            : await identityService.FindByEmailAsync(request.Email!.Trim(), cancellationToken);
        var email = WorkspaceInvitation.NormalizeEmail(target?.Email ?? request.Email!);

        if (target is not null && await db.WorkspaceMemberships.AnyAsync(
                m => m.WorkspaceId == workspace.Id && m.UserId == target.UserId, cancellationToken))
            throw new ConflictException("This person is already a member of the workspace.");

        var pending = await db.WorkspaceInvitations
            .Where(i => i.WorkspaceId == workspace.Id && i.Status == InvitationStatus.Pending)
            .ToListAsync(cancellationToken);
        var previous = pending.FirstOrDefault(i => i.Email == email);

        if (previous is { IsOpen: true })
            throw new ConflictException("An invitation for this person is already waiting for an answer.");
        if (pending.Count(i => i.IsOpen) >= MaxPending)
            throw new ConflictException($"A workspace can have at most {MaxPending} open invitations.");

        var dayAgo = DateTime.UtcNow.AddDays(-1);
        if (await db.WorkspaceInvitations.CountAsync(
                i => i.InvitedByUserId == me && i.CreatedAt > dayAgo, cancellationToken) >= MaxPerDay)
            throw new ConflictException($"You can send at most {MaxPerDay} invitations a day. Try again tomorrow.");

        if (previous is not null)
        {
            // Saved first: only one pending invitation per email is allowed by a unique index.
            previous.Revoke();
            await db.SaveChangesAsync(cancellationToken);
        }

        var (token, hash) = SecureToken.Create();
        var invitation = WorkspaceInvitation.Create(workspace.Id, email, target?.UserId, me, hash);
        db.WorkspaceInvitations.Add(invitation);

        var actor = await identityService.GetProfileAsync(me, cancellationToken);
        var message = $"{actor?.DisplayName} invited you to join \"{workspace.Name}\".";
        var link = links.Invitation(token);

        await notifier.NotifyAsync(
            [target?.UserId],
            new NotificationEvent(NotificationType.WorkspaceMembership, me, message, workspace.Id),
            cancellationToken,
            allowEmail: false);

        emailQueue.Enqueue(email, new EmailContent(
            message,
            "You have been invited",
            message + $"\nThe invitation expires in {WorkspaceInvitation.Lifetime.Days} days. If you do not know the sender, ignore this email.",
            "View invitation",
            link));

        await db.SaveChangesAsync(cancellationToken);
        return new InvitationResponse(
            invitation.Id, invitation.Email, invitation.CreatedAt, invitation.ExpiresAt, false, link);
    }

    /// A user id is accepted only for someone who shares a workspace with the caller.
    /// Anyone else gets the same 404 as a user that does not exist.
    private async Task<UserProfileResult> FindSharedUserAsync(Guid userId, Guid me, CancellationToken cancellationToken)
    {
        var sharesWorkspace = await db.WorkspaceMemberships.AnyAsync(
            m => m.UserId == userId
                 && db.WorkspaceMemberships.Any(mine => mine.UserId == me && mine.WorkspaceId == m.WorkspaceId),
            cancellationToken);

        return (sharesWorkspace ? await identityService.GetProfileAsync(userId, cancellationToken) : null)
            ?? throw new NotFoundException("User not found.");
    }
}

public record GetWorkspaceInvitationsQuery(Guid WorkspaceId)
    : IRequest<IReadOnlyList<InvitationResponse>>, IRequireWorkspaceOwner;

public class GetWorkspaceInvitationsQueryHandler(IApplicationDbContext db)
    : IRequestHandler<GetWorkspaceInvitationsQuery, IReadOnlyList<InvitationResponse>>
{
    public async Task<IReadOnlyList<InvitationResponse>> Handle(
        GetWorkspaceInvitationsQuery request, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        return await db.WorkspaceInvitations.AsNoTracking()
            .Where(i => i.WorkspaceId == request.WorkspaceId && i.Status == InvitationStatus.Pending)
            .OrderByDescending(i => i.CreatedAt)
            .Select(i => new InvitationResponse(i.Id, i.Email, i.CreatedAt, i.ExpiresAt, i.ExpiresAt <= now, null))
            .ToListAsync(cancellationToken);
    }
}

public record RevokeInvitationCommand(Guid WorkspaceId, Guid InvitationId) : IRequest, IRequireWorkspaceOwner;

public class RevokeInvitationCommandHandler(IApplicationDbContext db) : IRequestHandler<RevokeInvitationCommand>
{
    public async Task Handle(RevokeInvitationCommand request, CancellationToken cancellationToken)
    {
        var invitation = await db.WorkspaceInvitations.FirstOrDefaultAsync(
                i => i.Id == request.InvitationId && i.WorkspaceId == request.WorkspaceId, cancellationToken)
            ?? throw new NotFoundException("Invitation not found.");

        invitation.Revoke();
        await db.SaveChangesAsync(cancellationToken);
    }
}

public record MyInvitationResponse(Guid Id, string WorkspaceName, string InvitedBy, DateTime ExpiresAt);

/// Open invitations addressed to the caller, plus the one behind a link when a token is given.
public record GetMyInvitationsQuery(string? Token) : IRequest<IReadOnlyList<MyInvitationResponse>>;

/// Answers an invitation. The token is needed only when it was opened from a link.
public record RespondToInvitationCommand(Guid InvitationId, bool Accept, string? Token) : IRequest<RespondToInvitationResponse>;

public record RespondToInvitationResponse(Guid? WorkspaceId);

internal static class InvitationQueries
{
    /// An invitation is mine when it named my account, when it was sent to my confirmed
    /// address, or when I hold its link and my account uses that address. An unconfirmed
    /// address alone is not enough: anyone can register with someone else's email.
    public static IQueryable<WorkspaceInvitation> InvitationsFor(
        this IApplicationDbContext db, UserProfileResult me, string? token)
    {
        var email = WorkspaceInvitation.NormalizeEmail(me.Email);
        var hash = string.IsNullOrEmpty(token) ? null : SecureToken.Hash(token);
        var now = DateTime.UtcNow;

        return db.WorkspaceInvitations.Where(i =>
            i.Status == InvitationStatus.Pending && i.ExpiresAt > now
            && (i.InvitedUserId == me.UserId
                || (i.Email == email && (me.EmailConfirmed || i.TokenHash == hash))));
    }
}

public class GetMyInvitationsQueryHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService)
    : IRequestHandler<GetMyInvitationsQuery, IReadOnlyList<MyInvitationResponse>>
{
    public async Task<IReadOnlyList<MyInvitationResponse>> Handle(
        GetMyInvitationsQuery request, CancellationToken cancellationToken)
    {
        var me = await identityService.GetProfileAsync(currentUser.RequireUserId(), cancellationToken)
            ?? throw new NotFoundException("User not found.");

        var rows = await db.InvitationsFor(me, request.Token)
            .AsNoTracking()
            .Join(db.Workspaces, i => i.WorkspaceId, w => w.Id, (i, w) => new { Invitation = i, w.Name })
            .OrderByDescending(x => x.Invitation.CreatedAt)
            .ToListAsync(cancellationToken);

        var inviters = await identityService.GetUsersByIdsAsync(
            rows.Select(r => r.Invitation.InvitedByUserId), cancellationToken);

        return rows
            .Select(r => new MyInvitationResponse(
                r.Invitation.Id, r.Name,
                inviters.TryGetValue(r.Invitation.InvitedByUserId, out var u) ? u.DisplayName : "Someone",
                r.Invitation.ExpiresAt))
            .ToList();
    }
}

public class RespondToInvitationCommandHandler(
    IApplicationDbContext db, ICurrentUser currentUser, IIdentityService identityService, INotifier notifier)
    : IRequestHandler<RespondToInvitationCommand, RespondToInvitationResponse>
{
    public async Task<RespondToInvitationResponse> Handle(
        RespondToInvitationCommand request, CancellationToken cancellationToken)
    {
        var me = await identityService.GetProfileAsync(currentUser.RequireUserId(), cancellationToken)
            ?? throw new NotFoundException("User not found.");

        var invitation = await db.InvitationsFor(me, request.Token)
                .FirstOrDefaultAsync(i => i.Id == request.InvitationId, cancellationToken)
            ?? throw new NotFoundException("Invitation not found. It may have expired or been withdrawn.");

        var workspace = await db.Workspaces.FirstAsync(w => w.Id == invitation.WorkspaceId, cancellationToken);

        if (request.Accept)
        {
            if (await db.WorkspaceMemberships.AnyAsync(
                    m => m.WorkspaceId == workspace.Id && m.UserId == me.UserId, cancellationToken))
                throw new ConflictException("You are already a member of this workspace.");

            db.WorkspaceMemberships.Add(workspace.AddMember(me.UserId));
            invitation.Accept();
        }
        else
        {
            invitation.Decline();
        }

        var verb = request.Accept ? "accepted" : "declined";
        await notifier.NotifyAsync(
            [invitation.InvitedByUserId],
            new NotificationEvent(
                NotificationType.WorkspaceMembership, me.UserId,
                $"{me.DisplayName} {verb} your invitation to \"{workspace.Name}\".", workspace.Id),
            cancellationToken);

        await db.SaveChangesAsync(cancellationToken);
        return new RespondToInvitationResponse(request.Accept ? workspace.Id : null);
    }
}
