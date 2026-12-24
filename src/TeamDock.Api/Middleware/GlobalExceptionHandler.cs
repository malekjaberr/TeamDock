using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Common.Exceptions;
using TeamDock.Domain.Common;

namespace TeamDock.Api.Middleware;

public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var problem = exception switch
        {
            ValidationException ex => CreateValidationProblem(ex),
            NotFoundException ex => CreateProblem(StatusCodes.Status404NotFound, "Resource not found", ex.Message),
            ForbiddenException ex => CreateProblem(StatusCodes.Status403Forbidden, "Forbidden", ex.Message),
            ConflictException ex => CreateProblem(StatusCodes.Status409Conflict, "Conflict", ex.Message),
            UnauthorizedException ex => CreateProblem(StatusCodes.Status401Unauthorized, "Unauthorized", ex.Message),
            DomainException ex => CreateProblem(StatusCodes.Status409Conflict, "Business rule violation", ex.Message),
            BadRequestException ex => CreateProblem(StatusCodes.Status400BadRequest, "Bad request", ex.Message),


            _ => null
        };

        if (exception is NotFoundException or ForbiddenException or ConflictException
    or UnauthorizedException or BadRequestException or DomainException)
        {
            _logger.LogInformation(
                "Handled {ExceptionType} on {Method} {Path}",
                exception.GetType().Name,
                httpContext.Request.Method,
                httpContext.Request.Path);
        }

        if (problem is null)
        {
            _logger.LogError(exception, "Unhandled exception occurred");
            problem = CreateProblem(
                StatusCodes.Status500InternalServerError,
                "Server error",
                "An unexpected error occurred.");
        }

        httpContext.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;
        // The runtime type matters: serialized as ProblemDetails, the per-field errors would be dropped.
        await httpContext.Response.WriteAsJsonAsync(problem, problem.GetType(), cancellationToken);

        return true;
    }

    private static ProblemDetails CreateProblem(int status, string title, string detail) => new()
    {
        Status = status,
        Title = title,
        Detail = detail
    };

    private static ValidationProblemDetails CreateValidationProblem(ValidationException ex)
    {
        var errors = ex.Errors
            .GroupBy(e => e.PropertyName)
            .ToDictionary(
                g => g.Key,
                g => g.Select(e => e.ErrorMessage).ToArray());

        return new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "Validation failed"
        };
    }
}