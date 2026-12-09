namespace Booths.Application.Statistics.Interfaces;

public static class StatsCacheTags
{
    public const string Events = "stats:events";
    public const string Sectors = "stats:sectors";
    public const string Venues = "stats:venues";
    public const string VisitorServices = "stats:visitor-services";
    public const string ServicePages = "stats:service-pages";
    public const string HomeSections = "stats:home-sections";
    public const string SiteSettings = "stats:site-settings";
    public const string LegalPages = "stats:legal-pages";
    public const string Audit = "stats:audit";

    public static readonly IReadOnlyList<string> AllOverviewTags = new[]
    {
        Events,
        Sectors,
        Venues,
        VisitorServices,
        ServicePages,
        HomeSections,
        SiteSettings,
        LegalPages,
        Audit
    };
}

public interface IStatsCache
{
    Task<T> GetOrCreateAsync<T>(
        string key,
        TimeSpan ttl,
        IEnumerable<string> tags,
        Func<CancellationToken, Task<T>> factory,
        CancellationToken cancellationToken = default);

    void InvalidateTags(params string[] tags);
}
