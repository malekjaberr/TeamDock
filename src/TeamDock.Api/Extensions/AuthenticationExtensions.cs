using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using TeamDock.Infrastructure.Authentication;
using TeamDock.Application.Common.Abstractions;

namespace TeamDock.Api.Extensions;

public static class AuthenticationExtensions
{
    public static IServiceCollection AddJwtAuthentication(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var settings = configuration
            .GetSection(JwtSettings.SectionName)
            .Get<JwtSettings>()
            ?? throw new InvalidOperationException("Jwt settings are not configured.");

        if (string.IsNullOrWhiteSpace(settings.SecretKey) || settings.SecretKey.Length < 32)
            throw new InvalidOperationException("Jwt:SecretKey must be at least 32 characters.");

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;

                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = settings.Issuer,
                    ValidateAudience = true,
                    ValidAudience = settings.Audience,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(settings.SecretKey)),
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = "name"
                };
                options.Events = new JwtBearerEvents
                {
                    OnTokenValidated = async context =>
                    {
                        var sub = context.Principal?.FindFirst("sub")?.Value;
                        var stamp = context.Principal?.FindFirst("sstamp")?.Value;

                        var sid = context.Principal?.FindFirst("sid")?.Value;

                        if (!Guid.TryParse(sub, out var userId) || string.IsNullOrEmpty(stamp)
                            || !Guid.TryParse(sid, out var sessionId))
                        {
                            context.Fail("Token has no security stamp or session.");
                            return;
                        }

                        var identity = context.HttpContext.RequestServices.GetRequiredService<IIdentityService>();

                        if (!await identity.IsSecurityStampValidAsync(userId, stamp, context.HttpContext.RequestAborted))
                        {
                            context.Fail("Security stamp is no longer valid.");
                            return;
                        }

                        // Signing out ends the access token at once instead of when it expires.
                        var sessions = context.HttpContext.RequestServices.GetRequiredService<ISessionService>();

                        if (!await sessions.IsAliveAsync(userId, sessionId, context.HttpContext.RequestAborted))
                            context.Fail("The session has ended.");
                    }
                };
            });

        services.AddAuthorization();

        return services;
    }
}