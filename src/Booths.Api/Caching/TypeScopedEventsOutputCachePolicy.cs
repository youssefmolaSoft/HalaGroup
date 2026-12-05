using Booths.Domain.Enums;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Caching;

public sealed class TypeScopedEventsOutputCachePolicy : IOutputCachePolicy
{
    public static readonly TypeScopedEventsOutputCachePolicy Instance = new();

    private TypeScopedEventsOutputCachePolicy()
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
        context.CacheVaryByRules.QueryKeys = "*";
        context.CacheVaryByRules.HeaderNames = "Accept-Language";

        var typeRaw = request.Query["type"].FirstOrDefault();
        var isConference = string.Equals(typeRaw, "Conference", StringComparison.OrdinalIgnoreCase)
                        || string.Equals(typeRaw, ((int)ExhibitionType.Conference).ToString(), StringComparison.Ordinal);

        context.Tags.Add(isConference ? "conferences" : "exhibitions");

        if (request.Path.StartsWithSegments("/api/v1/sectors", StringComparison.OrdinalIgnoreCase))
        {
            context.Tags.Add("sectors");
        }

        return ValueTask.CompletedTask;
    }

    public ValueTask ServeFromCacheAsync(OutputCacheContext context, CancellationToken cancellationToken)
        => ValueTask.CompletedTask;

    public ValueTask ServeResponseAsync(OutputCacheContext context, CancellationToken cancellationToken)
    {
        var response = context.HttpContext.Response;
        if (response.StatusCode != StatusCodes.Status200OK &&
            response.StatusCode != StatusCodes.Status204NoContent &&
            response.StatusCode != StatusCodes.Status404NotFound)
        {
            context.AllowCacheStorage = false;
        }

        return ValueTask.CompletedTask;
    }
}
