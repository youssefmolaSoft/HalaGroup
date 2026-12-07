using System.Net;
using System.Text.Json;
using Booths.Application.Common.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            _logger.LogDebug("Request was aborted by the client: {Path}", context.Request.Path);
            if (!context.Response.HasStarted)
            {
                context.Response.StatusCode = 499; // Client Closed Request
            }
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var problemDetails = new ProblemDetails
        {
            Instance = context.Request.Path
        };

        switch (exception)
        {
            case NotFoundException notFound:
                context.Response.StatusCode = (int)HttpStatusCode.NotFound;
                problemDetails.Status = (int)HttpStatusCode.NotFound;
                problemDetails.Title = "Not Found";
                problemDetails.Detail = notFound.Message;
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.4";
                break;

            case UnauthorizedException unauthorized:
                context.Response.StatusCode = (int)HttpStatusCode.Unauthorized;
                problemDetails.Status = (int)HttpStatusCode.Unauthorized;
                problemDetails.Title = "Unauthorized";
                problemDetails.Detail = unauthorized.Message;
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc7235#section-3.1";
                break;

            case ForbiddenException forbidden:
                context.Response.StatusCode = (int)HttpStatusCode.Forbidden;
                problemDetails.Status = (int)HttpStatusCode.Forbidden;
                problemDetails.Title = "Forbidden";
                problemDetails.Detail = forbidden.Message;
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.3";
                break;

            case AccountLockedException locked:
                context.Response.StatusCode = StatusCodes.Status423Locked;
                problemDetails.Status = StatusCodes.Status423Locked;
                problemDetails.Title = "Account Locked";
                problemDetails.Detail = locked.Message;
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc4918#section-11.5";
                if (locked.LockoutEnd.HasValue)
                {
                    problemDetails.Extensions["lockoutEnd"] = locked.LockoutEnd.Value.ToString("o");
                }
                break;

            case BusinessRuleException businessRule:
                context.Response.StatusCode = (int)HttpStatusCode.UnprocessableEntity;
                problemDetails.Status = (int)HttpStatusCode.UnprocessableEntity;
                problemDetails.Title = "Business Rule Violation";
                problemDetails.Detail = businessRule.Message;
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc4918#section-11.2";
                problemDetails.Extensions["errors"] = businessRule.Errors;
                break;

            case Booths.Application.Common.Exceptions.ValidationException appValidationEx:
                context.Response.StatusCode = (int)HttpStatusCode.UnprocessableEntity;
                problemDetails.Status = (int)HttpStatusCode.UnprocessableEntity;
                problemDetails.Title = "Validation Failed";
                problemDetails.Detail = appValidationEx.Message;
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc4918#section-11.2";
                problemDetails.Extensions["errors"] = appValidationEx.Errors;
                break;

            case FluentValidation.ValidationException validationEx:
                context.Response.StatusCode = (int)HttpStatusCode.BadRequest;
                problemDetails.Status = (int)HttpStatusCode.BadRequest;
                problemDetails.Title = "Validation Failed";
                problemDetails.Detail = "One or more validation errors occurred.";
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.1";
                problemDetails.Extensions["errors"] = validationEx.Errors
                    .GroupBy(e => e.PropertyName)
                    .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
                break;

            case ConcurrencyConflictException concurrencyEx:
                var conflictStatus = concurrencyEx.IsPreconditionFailed
                    ? StatusCodes.Status412PreconditionFailed
                    : StatusCodes.Status409Conflict;
                context.Response.StatusCode = conflictStatus;
                problemDetails.Status = conflictStatus;
                problemDetails.Title = concurrencyEx.IsPreconditionFailed ? "Precondition Failed" : "Concurrency Conflict";
                problemDetails.Detail = concurrencyEx.Message;
                problemDetails.Type = concurrencyEx.IsPreconditionFailed
                    ? "https://datatracker.ietf.org/doc/html/rfc7232#section-4.2"
                    : "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.8";
                break;

            default:
                _logger.LogError(exception, "An unhandled exception occurred: {Message}", exception.Message);
                context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
                problemDetails.Status = (int)HttpStatusCode.InternalServerError;
                problemDetails.Title = "An error occurred while processing your request.";
                problemDetails.Detail = "حدث خطأ غير متوقع في الخادم. يرجى المحاولة لاحقاً.";
                problemDetails.Type = "https://datatracker.ietf.org/doc/html/rfc7231#section-6.6.1";
                break;
        }

        context.Response.ContentType = "application/problem+json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(problemDetails));
    }
}
