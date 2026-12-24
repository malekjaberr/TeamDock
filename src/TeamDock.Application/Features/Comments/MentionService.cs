using TeamDock.Domain.Comments;

namespace TeamDock.Application.Features.Comments;

public record MentionResponse(Guid UserId, string DisplayName);

internal static class MentionService
{
    public const int MaxMentions = 20;

    /// Keeps the mentions whose "@Display name" is really in the text.
    /// Mentioning someone outside the workspace is rejected.
    public static async Task<List<MentionResponse>> ResolveMentionsAsync(
        this IApplicationDbContext db, IIdentityService identityService, Guid workspaceId,
        string content, IReadOnlyList<Guid>? userIds, CancellationToken cancellationToken)
    {
        var ids = (userIds ?? []).Distinct().ToList();
        if (ids.Count == 0)
            return [];

        var members = await db.WorkspaceMemberships.CountAsync(
            m => m.WorkspaceId == workspaceId && ids.Contains(m.UserId), cancellationToken);
        if (members != ids.Count)
            throw new BadRequestException("Only members of the workspace can be mentioned.");

        var users = await identityService.GetUsersByIdsAsync(ids, cancellationToken);
        return users.Values
            .Where(u => content.Contains("@" + u.DisplayName, StringComparison.Ordinal))
            .Select(u => new MentionResponse(u.UserId, u.DisplayName))
            .ToList();
    }

    public static IEnumerable<CommentMention> ToEntities(this IEnumerable<MentionResponse> mentions, Guid commentId) =>
        mentions.Select(m => CommentMention.Create(commentId, m.UserId));
}
