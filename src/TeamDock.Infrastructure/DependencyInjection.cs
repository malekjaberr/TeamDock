
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Infrastructure.Authentication;
using TeamDock.Infrastructure.Email;
using TeamDock.Infrastructure.Files;
using TeamDock.Infrastructure.Identity;
using TeamDock.Infrastructure.Persistence;

namespace TeamDock.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        // Database
        var connectionString = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException(
                "Connection string 'Default' is not configured.");

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString));

        // Identity
        services
            .AddIdentityCore<ApplicationUser>(options =>
            {
                // Password policy
                options.Password.RequiredLength = 8;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireNonAlphanumeric = false;

                // Lockout
                options.Lockout.AllowedForNewUsers = true;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan =
                    TimeSpan.FromMinutes(15);

                // User
                options.User.RequireUniqueEmail = true;
            })
            .AddRoles<IdentityRole<Guid>>()
            .AddEntityFrameworkStores<ApplicationDbContext>();

        // Services
        services.AddScoped<IIdentityService, IdentityService>();

        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();

        services.AddScoped<IApplicationDbContext>(sp =>
        sp.GetRequiredService<ApplicationDbContext>());
        services.AddScoped<AuditRecorder>();

        // Files
        services.AddScoped<IFileStorage, DatabaseFileStorage>();

        // Email
        var emailSection = configuration.GetSection(EmailSettings.SectionName);
        (emailSection.Get<EmailSettings>() ?? new EmailSettings()).Validate();
        services.Configure<EmailSettings>(emailSection);
        services.AddHttpClient<IEmailSender, EmailSender>();
        services.AddScoped<IEmailQueue, EmailQueue>();
        services.AddSingleton<IAppLinks, AppLinks>();
        services.AddSingleton<OutboxSignal>();
        services.AddHostedService<EmailDispatcher>();

        return services;
    }
}
