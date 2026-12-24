namespace TeamDock.Application.Common.Extensions;

public static class CurrentUserExtensions
{
    public static Guid RequireUserId(this ICurrentUser currentUser) =>
        currentUser.UserId ?? throw new UnauthorizedException("Authentication is required.");
}
