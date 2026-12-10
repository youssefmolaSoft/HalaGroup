namespace Booths.Api.Extensions;

internal static class SearchQueryExtensions
{
    internal static string? ReadSearch(this IQueryCollection query, bool publicAlias = false)
    {
        if (query.TryGetValue("search", out var search)) return search[0] ?? string.Empty;
        if (publicAlias && query.TryGetValue("q", out search)) return search[0] ?? string.Empty;
        return null;
    }
}
