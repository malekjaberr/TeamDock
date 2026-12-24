namespace TeamDock.Api.Extensions;

public static class CorsExtensions
{
    public const string PolicyName = "DefaultCors";

    public static IServiceCollection AddConfiguredCors(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var origins = configuration
            .GetSection("Cors:AllowedOrigins")
            .Get<string[]>() ?? [];

        services.AddCors(options =>
        {
            options.AddPolicy(PolicyName, policy =>
            {
                if (origins.Length > 0)
                {
                    policy.WithOrigins(origins)
                          .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
                          .WithHeaders("Authorization", "Content-Type")
                          .WithExposedHeaders("Content-Disposition");
                }
            });
        });

        return services;
    }
}