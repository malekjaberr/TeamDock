namespace TeamDock.Application.Common.Abstractions;

public record AccessToken(string Token, DateTime ExpiresAtUtc);

public interface IJwtTokenGenerator
{
    AccessToken Generate(Guid userId, string email, string displayName, string securityStamp, Guid sessionId);
}