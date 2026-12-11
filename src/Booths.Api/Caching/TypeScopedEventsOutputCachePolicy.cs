using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Caching;

public sealed class TypeScopedEventsOutputCachePolicy : IOutputCachePolicy
{
    public static readonly TypeScopedEventsOutputCachePolicy Instance = new();
    internal static readonly object UpcomingEventsKey = new();
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);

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

        context.ResponseExpirationTimeSpan = CacheDuration;
        context.CacheVaryByRules.QueryKeys = "*";
        context.CacheVaryByRules.HeaderNames = "Accept-Language";

        if (request.Path.StartsWithSegments("/api/v1/exhibitions/sitemap", StringComparison.OrdinalIgnoreCase))
        {
            context.Tags.Add("exhibitions");
            context.Tags.Add("conferences");
        }
        else
        {
            var typeRaw = request.Query["type"].FirstOrDefault();
            var isConference = string.Equals(typeRaw, "Conference", StringComparison.OrdinalIgnoreCase)
                            || string.Equals(typeRaw, ((int)ExhibitionType.Conference).ToString(), StringComparison.Ordinal);

            context.Tags.Add(isConference ? "conferences" : "exhibitions");
        }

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

        if (context.HttpContext.Items[UpcomingEventsKey] is IReadOnlyList<ExhibitionListDto> upcoming)
        {
            var clock = context.HttpContext.RequestServices.GetRequiredService<TimeProvider>();
            var cacheExpiresAt = clock.GetUtcNow().UtcDateTime.Add(CacheDuration);
            if (upcoming.Any(e => Exhibition.CalculateTemporalStatus(e.StartDate, e.EndDate, e.TimeZoneId, cacheExpiresAt) == TemporalStatus.Past))
            {
                context.AllowCacheStorage = false;
            }
        }

        return ValueTask.CompletedTask;
    }
}
