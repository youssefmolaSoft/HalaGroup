using Booths.Domain.Enums;

namespace Booths.Application.Statistics.Dtos;

public sealed class AdminStatsOverviewDto
{
    public StatsMetaDto Meta { get; init; } = new();
    public StatsKpisDto Kpis { get; init; } = new();
    public StatsChartsDto Charts { get; init; } = new();
    public NeedsAttentionDto NeedsAttention { get; init; } = new();
    public IReadOnlyList<RecentAuditActivityDto>? RecentActivity { get; init; }
}

public sealed class StatsMetaDto
{
    public int SelectedYear { get; init; }
    public string SelectedType { get; init; } = "all";
    public string ResolvedLocale { get; init; } = "ar";
    public IReadOnlyList<int> AvailableYears { get; init; } = Array.Empty<int>();
    public DateTime GeneratedAtUtc { get; init; }
    public bool CanViewAuditLog { get; init; }
}

public sealed class StatsKpisDto
{
    public EventKpiCountsDto Exhibitions { get; init; } = new();
    public EventKpiCountsDto Conferences { get; init; } = new();
    public NextUpcomingEventDto? NextEvent { get; init; }
    public EntityTotalsDto Entities { get; init; } = new();
}

public sealed class EventKpiCountsDto
{
    public int Total { get; init; }
    public int Published { get; init; }
    public int Draft { get; init; }
    public int Archived { get; init; }
    public int Upcoming { get; init; }
    public int Ongoing { get; init; }
    public int CompletedSelectedYear { get; init; }
}

public sealed class NextUpcomingEventDto
{
    public Guid Id { get; init; }
    public ExhibitionType Type { get; init; }
    public string Name { get; init; } = string.Empty;
    public DateOnly StartDate { get; init; }
    public DateOnly EndDate { get; init; }
    public string TimeZoneId { get; init; } = "Europe/Istanbul";
    public int DaysRemaining { get; init; }
    public string VenueName { get; init; } = string.Empty;
    public string City { get; init; } = string.Empty;
    public string Country { get; init; } = string.Empty;
    public string EditUrl { get; init; } = string.Empty;
}

public sealed class EntityTotalsDto
{
    public EntityTotalCountDto Venues { get; init; } = new();
    public EntityTotalCountDto Sectors { get; init; } = new();
    public EntityTotalCountDto VisitorServices { get; init; } = new();
    public EntityTotalCountDto ServicePages { get; init; } = new();
    public EntityTotalCountDto Testimonials { get; init; } = new();
    public EntityTotalCountDto GalleryImages { get; init; } = new();
}

public sealed class EntityTotalCountDto
{
    public int Active { get; init; }
    public int Total { get; init; }
    public bool HasActiveFlag { get; init; }
}

public sealed class StatsChartsDto
{
    public IReadOnlyList<MonthlyEventsPointDto> MonthlyEvents { get; init; } = Array.Empty<MonthlyEventsPointDto>();
    public IReadOnlyList<BreakdownItemDto> BySector { get; init; } = Array.Empty<BreakdownItemDto>();
    public IReadOnlyList<LocationBreakdownItemDto> ByLocation { get; init; } = Array.Empty<LocationBreakdownItemDto>();
    public StatusDistributionDto StatusDistribution { get; init; } = new();
}

public sealed class MonthlyEventsPointDto
{
    public int Month { get; init; }
    public int ExhibitionsCount { get; init; }
    public int ConferencesCount { get; init; }
    public int TotalCount { get; init; }
}

public sealed class BreakdownItemDto
{
    public string Key { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public int Count { get; init; }
    public bool IsOther { get; init; }
}

public sealed class LocationBreakdownItemDto
{
    public string City { get; init; } = string.Empty;
    public string Country { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public int Count { get; init; }
    public bool IsOther { get; init; }
}

public sealed class StatusDistributionDto
{
    public int Upcoming { get; init; }
    public int Ongoing { get; init; }
    public int CompletedSelectedYear { get; init; }
    public int Total { get; init; }
}

public sealed class NeedsAttentionDto
{
    public int TotalCount { get; init; }
    public IReadOnlyList<AttentionRuleGroupDto> Rules { get; init; } = Array.Empty<AttentionRuleGroupDto>();
}

public sealed class AttentionRuleGroupDto
{
    public string RuleKey { get; init; } = string.Empty;
    public int Count { get; init; }
    public IReadOnlyList<AttentionItemDto> Items { get; init; } = Array.Empty<AttentionItemDto>();
}

public sealed class AttentionItemDto
{
    public Guid Id { get; init; }
    public string EntityType { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string EditUrl { get; init; } = string.Empty;
    public string? SecondaryEditUrl { get; init; }
    public string Severity { get; init; } = "warning";
    public DateOnly? StartDate { get; init; }
    public int? DaysUntilStart { get; init; }
    public IReadOnlyList<string> MissingFields { get; init; } = Array.Empty<string>();
    public IReadOnlyList<string> MissingLocales { get; init; } = Array.Empty<string>();
    public bool RequiredLocaleMissing { get; init; }
    public string? DetailCode { get; init; }
}

public sealed class RecentAuditActivityDto
{
    public Guid Id { get; init; }
    public string EventType { get; init; } = string.Empty;
    public string Category { get; init; } = "security";
    public string ActorName { get; init; } = string.Empty;
    public string TargetType { get; init; } = string.Empty;
    public string? TargetLabel { get; init; }
    public string? TargetUrl { get; init; }
    public bool RecordExists { get; init; }
    public DateTime TimestampUtc { get; init; }
}
