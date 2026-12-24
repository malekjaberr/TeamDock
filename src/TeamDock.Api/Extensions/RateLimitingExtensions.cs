using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace TeamDock.Api.Extensions;

public static class RateLimitingExtensions
{
    public const string AuthPolicy = "auth";

    /// Silent renewals come from every open tab, so this one is wider.
    public const string SessionPolicy = "session";

    /// Requests that make the server send email.
    public const string EmailPolicy = "email";
    public const string UploadPolicy = "upload";

    public static IServiceCollection AddAuthRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            options.AddPolicy(AuthPolicy, ctx => PerMinute(ClientAddress(ctx), 10));
            options.AddPolicy(SessionPolicy, ctx => PerMinute(ClientAddress(ctx), 60));
            options.AddPolicy(EmailPolicy, ctx => PerMinute(UserOrAddress(ctx), 10));
            options.AddPolicy(UploadPolicy, ctx => PerMinute(UserOrAddress(ctx), 30));
        });

        return services;
    }

    private static RateLimitPartition<string> PerMinute(string key, int permits) =>
        RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = permits,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        });

    private static string ClientAddress(HttpContext context) =>
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    private static string UserOrAddress(HttpContext context) =>
        context.User.FindFirst("sub")?.Value ?? ClientAddress(context);
}