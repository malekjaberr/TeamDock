using System.Reflection;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Application.Common.Behaviors;
using TeamDock.Application.Common.Notifications;
using TeamDock.Application.Common.Security;

namespace TeamDock.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        var assembly = Assembly.GetExecutingAssembly();

        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(assembly);
            cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
            cfg.AddOpenBehavior(typeof(WorkspaceAuthorizationBehavior<,>));
        });

        services.AddValidatorsFromAssembly(assembly);

        services.AddScoped<IWorkspaceAccess, WorkspaceAccess>();

        services.AddScoped<IWorkspaceContext, WorkspaceContext>();

        services.AddScoped<ISessionService, SessionService>();
        services.AddScoped<INotifier, Notifier>();

        return services;
    }
}