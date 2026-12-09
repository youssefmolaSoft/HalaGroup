using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Caching;

public sealed class LegalPagesOutputCachePolicy : IOutputCachePolicy
{
    public static readonly LegalPagesOutputCachePolicy Instance = new();

    private LegalPagesOutputCachePolicy()
    {
    }

    public ValueTask CacheRequestAsync(OutputCacheContext context, CancellationToken cancellationToken)
    {
        var request = context.HttpContext.Request;
        var attemptOutputCaching = HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method);

        context.EnableOutputCaching = attemptOutputCaching;
        context.AllowCacheLookup = attemptOutputCaching;
        context.AllowCacheStorage = attemptOutputCaching;
        context.AllowLocking = true;

        context.ResponseExpirationTimeSpan = TimeSpan.FromMinutes(5);
        context.CacheVaryByRules.QueryKeys = new[] { "lang" };
        context.CacheVaryByRules.HeaderNames = new[] { "Accept-Language" };

        context.Tags.Add("legal-pages");

        var routeSlug = context.HttpContext.Request.RouteValues["slug"]?.ToString();
        if (!string.IsNullOrWhiteSpace(routeSlug))
        {
            context.Tags.Add($"legal-page:{routeSlug.Trim().ToLowerInvariant()}");
        }

        return ValueTask.CompletedTask;
    }

    public ValueTask ServeFromCacheAsync(OutputCacheContext context, CancellationToken cancellationToken)
        => ValueTask.CompletedTask;

    public ValueTask ServeResponseAsync(OutputCacheContext context, CancellationToken cancellationToken)
    {
        var status = context.HttpContext.Response.StatusCode;
        if (status != StatusCodes.Status200OK && status != StatusCodes.Status404NotFound)
        {
            context.AllowCacheStorage = false;
        }

        return ValueTask.CompletedTask;
    }
}
