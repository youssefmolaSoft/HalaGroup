using System.Text.RegularExpressions;
using Booths.Application.Common.Helpers;
using Booths.Application.Statistics.Dtos;
using Booths.Application.Statistics.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public sealed partial class AdminStatisticsService : IAdminStatisticsService
{
    private static readonly TimeSpan CacheTtl = TimeSpan.FromSeconds(60);
    private static readonly string[] RequiredLocales = ["ar", "en", "tr"];

    private readonly BoothsDbContext _context;
    private readonly IStatsCache _cache;
    private readonly TimeProvider _timeProvider;

    public AdminStatisticsService(
        BoothsDbContext context,
        IStatsCache cache,
        TimeProvider timeProvider)
    {
        _context = context;
        _cache = cache;
        _timeProvider = timeProvider;
    }

    public Task<AdminStatsOverviewDto> GetOverviewAsync(
        int? year,
        ExhibitionType? typeFilter,
        string locale,
        bool includeAuditLog,
        CancellationToken cancellationToken = default)
    {
        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var currentYear = Exhibition.GetLocalToday("Europe/Istanbul", utcNow).Year;
        var selectedYear = year ?? currentYear;
        var normalizedLocale = LocaleHelper.NormalizeLocale(locale);
        var typeKey = typeFilter switch
        {
            ExhibitionType.Exhibition => "exhibition",
            ExhibitionType.Conference => "conference",
            _ => "all"
        };

        var cacheKey = $"admin-stats:overview:{selectedYear}:{typeKey}:{normalizedLocale}:{includeAuditLog}";

        return _cache.GetOrCreateAsync(
            cacheKey,
            CacheTtl,
            StatsCacheTags.AllOverviewTags,
            ct => ComputeOverviewAsync(selectedYear, typeFilter, typeKey, normalizedLocale, includeAuditLog, currentYear, ct),
            cancellationToken);
    }

    private async Task<AdminStatsOverviewDto> ComputeOverviewAsync(
        int selectedYear,
        ExhibitionType? typeFilter,
        string typeKey,
        string locale,
        bool includeAuditLog,
        int currentYear,
        CancellationToken cancellationToken)
    {
        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var utcToday = DateOnly.FromDateTime(utcNow);
        var yearStart = new DateOnly(selectedYear, 1, 1);
        var yearEnd = new DateOnly(selectedYear, 12, 31);
        var minActiveEndDate = utcToday.AddDays(-1);

        // 1. Grouped SQL: Exhibition/Conference counts by (Type, Status)
        var statusGroups = await _context.Exhibitions
            .AsNoTracking()
            .GroupBy(e => new { e.Type, e.Status })
            .Select(g => new StatusGroupCount(g.Key.Type, g.Key.Status, g.Count()))
            .ToListAsync(cancellationToken);

        // 2. Scalar projection for Published events that are either active (EndDate >= minActiveEndDate)
        //    or ended within the selected year (using each event's TimeZoneId via shared Exhibition.CalculateTemporalStatus).
        var publishedTemporalCandidates = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published &&
                        (e.EndDate >= minActiveEndDate || (e.EndDate >= yearStart && e.EndDate <= yearEnd)))
            .Select(e => new PublishedTemporalProjection(
                e.Id,
                e.Type,
                e.StartDate,
                e.EndDate,
                e.TimeZoneId,
                e.VenueId))
            .ToListAsync(cancellationToken);

        var evaluated = publishedTemporalCandidates
            .Select(item => new
            {
                Item = item,
                Temporal = Exhibition.CalculateTemporalStatus(item.StartDate, item.EndDate, item.TimeZoneId, utcNow)
            })
            .ToList();

        var exhibitionKpi = BuildEventKpi(ExhibitionType.Exhibition, selectedYear, statusGroups, evaluated.Select(x => (x.Item, x.Temporal)));
        var conferenceKpi = BuildEventKpi(ExhibitionType.Conference, selectedYear, statusGroups, evaluated.Select(x => (x.Item, x.Temporal)));

        // Next upcoming published event (soonest StartDate across published upcoming events)
        var nextCandidate = evaluated
            .Where(x => x.Temporal == TemporalStatus.Upcoming)
            .OrderBy(x => x.Item.StartDate)
            .ThenBy(x => x.Item.Id)
            .Select(x => x.Item)
            .FirstOrDefault();

        NextUpcomingEventDto? nextEvent = null;
        if (nextCandidate != null)
        {
            nextEvent = await LoadNextEventDetailsAsync(nextCandidate, locale, utcNow, cancellationToken);
        }

        // Available years for selector
        var startYears = await _context.Exhibitions
            .AsNoTracking()
            .Select(e => e.StartDate.Year)
            .Distinct()
            .ToListAsync(cancellationToken);

        var endYears = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published)
            .Select(e => e.EndDate.Year)
            .Distinct()
            .ToListAsync(cancellationToken);

        var availableYears = startYears
            .Concat(endYears)
            .Append(currentYear)
            .Append(selectedYear)
            .Distinct()
            .OrderByDescending(y => y)
            .ToList();

        // 3. Entity totals (scalar queries only)
        var entities = await LoadEntityTotalsAsync(cancellationToken);

        // 4. Charts (Published events only, matching selectedYear and typeFilter)
        var monthlyEvents = await LoadMonthlyEventsChartAsync(yearStart, yearEnd, typeFilter, cancellationToken);
        var bySector = await LoadSectorChartAsync(yearStart, yearEnd, typeFilter, locale, cancellationToken);
        var byLocation = await LoadLocationChartAsync(yearStart, yearEnd, typeFilter, locale, cancellationToken);

        var filteredTemporal = evaluated
            .Where(x => !typeFilter.HasValue || x.Item.Type == typeFilter.Value)
            .ToList();

        var distUpcoming = filteredTemporal.Count(x => x.Temporal == TemporalStatus.Upcoming);
        var distOngoing = filteredTemporal.Count(x => x.Temporal == TemporalStatus.Ongoing);
        var distCompleted = filteredTemporal.Count(x => x.Temporal == TemporalStatus.Past && x.Item.EndDate.Year == selectedYear);

        var statusDistribution = new StatusDistributionDto
        {
            Upcoming = distUpcoming,
            Ongoing = distOngoing,
            CompletedSelectedYear = distCompleted,
            Total = distUpcoming + distOngoing + distCompleted
        };

        // 5. Needs attention rules
        var needsAttention = await LoadNeedsAttentionAsync(locale, utcNow, utcToday, cancellationToken);

        // 6. Recent activity (only if user has Permissions.Audit.Read)
        IReadOnlyList<RecentAuditActivityDto>? recentActivity = includeAuditLog
            ? await LoadRecentAuditAsync(locale, cancellationToken)
            : null;

        return new AdminStatsOverviewDto
        {
            Meta = new StatsMetaDto
            {
                SelectedYear = selectedYear,
                SelectedType = typeKey,
                ResolvedLocale = locale,
                AvailableYears = availableYears,
                GeneratedAtUtc = utcNow,
                CanViewAuditLog = includeAuditLog
            },
            Kpis = new StatsKpisDto
            {
                Exhibitions = exhibitionKpi,
                Conferences = conferenceKpi,
                NextEvent = nextEvent,
                Entities = entities
            },
            Charts = new StatsChartsDto
            {
                MonthlyEvents = monthlyEvents,
                BySector = bySector,
                ByLocation = byLocation,
                StatusDistribution = statusDistribution
            },
            NeedsAttention = needsAttention,
            RecentActivity = recentActivity
        };
    }

    private static EventKpiCountsDto BuildEventKpi(
        ExhibitionType type,
        int selectedYear,
        IEnumerable<StatusGroupCount> statusGroups,
        IEnumerable<(PublishedTemporalProjection Item, TemporalStatus Temporal)> evaluated)
    {
        int published = 0, draft = 0, archived = 0;
        foreach (var grp in statusGroups)
        {
            if (grp.Type != type) continue;
            switch (grp.Status)
            {
                case ExhibitionStatus.Published:
                    published = grp.Count;
                    break;
                case ExhibitionStatus.Draft:
                    draft = grp.Count;
                    break;
                case ExhibitionStatus.Archived:
                    archived = grp.Count;
                    break;
            }
        }

        var typeEvaluated = evaluated.Where(x => x.Item.Type == type).ToList();
        return new EventKpiCountsDto
        {
            Total = published + draft + archived,
            Published = published,
            Draft = draft,
            Archived = archived,
            Upcoming = typeEvaluated.Count(x => x.Temporal == TemporalStatus.Upcoming),
            Ongoing = typeEvaluated.Count(x => x.Temporal == TemporalStatus.Ongoing),
            CompletedSelectedYear = typeEvaluated.Count(x => x.Temporal == TemporalStatus.Past && x.Item.EndDate.Year == selectedYear)
        };
    }

    private async Task<NextUpcomingEventDto?> LoadNextEventDetailsAsync(
        PublishedTemporalProjection candidate,
        string locale,
        DateTime utcNow,
        CancellationToken cancellationToken)
    {
        var details = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Id == candidate.Id)
            .Select(e => new
            {
                e.Id,
                e.Type,
                e.StartDate,
                e.EndDate,
                e.TimeZoneId,
                Translations = e.Translations.Select(t => new { t.Locale, t.Name }).ToList(),
                VenueTranslations = e.Venue != null
                    ? e.Venue.Translations.Select(vt => new { vt.Locale, vt.Name, vt.City, vt.Country }).ToList()
                    : null
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (details == null) return null;

        var name = LocaleHelper.ResolveTranslationOrDefault(
            details.Translations,
            locale,
            t => t.Locale,
            t => !string.IsNullOrWhiteSpace(t.Name)).Translation?.Name ?? details.Id.ToString();

        var venueTrans = details.VenueTranslations != null && details.VenueTranslations.Count > 0
            ? LocaleHelper.ResolveTranslationOrDefault(details.VenueTranslations, locale, t => t.Locale).Translation
            : null;

        var localToday = Exhibition.GetLocalToday(details.TimeZoneId, utcNow);
        var daysRemaining = Math.Max(0, details.StartDate.DayNumber - localToday.DayNumber);

        return new NextUpcomingEventDto
        {
            Id = details.Id,
            Type = details.Type,
            Name = name,
            StartDate = details.StartDate,
            EndDate = details.EndDate,
            TimeZoneId = details.TimeZoneId,
            DaysRemaining = daysRemaining,
            VenueName = venueTrans?.Name ?? string.Empty,
            City = venueTrans?.City ?? string.Empty,
            Country = venueTrans?.Country ?? string.Empty,
            EditUrl = GetEventEditUrl(details.Type, details.Id)
        };
    }

    private async Task<EntityTotalsDto> LoadEntityTotalsAsync(CancellationToken cancellationToken)
    {
        var venuesTotal = await _context.Venues.AsNoTracking().CountAsync(cancellationToken);
        var venuesActive = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published)
            .Select(e => e.VenueId)
            .Distinct()
            .CountAsync(cancellationToken);

        var sectorsTotal = await _context.Sectors.AsNoTracking().CountAsync(cancellationToken);
        var sectorsActive = await _context.ExhibitionSectors
            .AsNoTracking()
            .Where(es => es.Exhibition.Status == ExhibitionStatus.Published)
            .Select(es => es.SectorId)
            .Distinct()
            .CountAsync(cancellationToken);

        var vsCounts = await _context.VisitorServices
            .AsNoTracking()
            .GroupBy(v => v.IsActive)
            .Select(g => new { IsActive = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var spCounts = await _context.ServicePages
            .AsNoTracking()
            .GroupBy(s => s.IsPublished)
            .Select(g => new { IsPublished = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var tCounts = await _context.Testimonials
            .AsNoTracking()
            .GroupBy(t => t.IsActive)
            .Select(g => new { IsActive = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var gCounts = await _context.GalleryImages
            .AsNoTracking()
            .GroupBy(g => g.IsActive)
            .Select(g => new { IsActive = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        return new EntityTotalsDto
        {
            Venues = new EntityTotalCountDto { Active = venuesActive, Total = venuesTotal, HasActiveFlag = false },
            Sectors = new EntityTotalCountDto { Active = sectorsActive, Total = sectorsTotal, HasActiveFlag = false },
            VisitorServices = new EntityTotalCountDto
            {
                Active = vsCounts.Where(x => x.IsActive).Sum(x => x.Count),
                Total = vsCounts.Sum(x => x.Count),
                HasActiveFlag = true
            },
            ServicePages = new EntityTotalCountDto
            {
                Active = spCounts.Where(x => x.IsPublished).Sum(x => x.Count),
                Total = spCounts.Sum(x => x.Count),
                HasActiveFlag = true
            },
            Testimonials = new EntityTotalCountDto
            {
                Active = tCounts.Where(x => x.IsActive).Sum(x => x.Count),
                Total = tCounts.Sum(x => x.Count),
                HasActiveFlag = true
            },
            GalleryImages = new EntityTotalCountDto
            {
                Active = gCounts.Where(x => x.IsActive).Sum(x => x.Count),
                Total = gCounts.Sum(x => x.Count),
                HasActiveFlag = true
            }
        };
    }

    private async Task<IReadOnlyList<MonthlyEventsPointDto>> LoadMonthlyEventsChartAsync(
        DateOnly yearStart,
        DateOnly yearEnd,
        ExhibitionType? typeFilter,
        CancellationToken cancellationToken)
    {
        var query = _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published &&
                        e.StartDate >= yearStart &&
                        e.StartDate <= yearEnd);

        if (typeFilter.HasValue)
        {
            query = query.Where(e => e.Type == typeFilter.Value);
        }

        var grouped = await query
            .GroupBy(e => new { e.StartDate.Month, e.Type })
            .Select(g => new { g.Key.Month, g.Key.Type, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var points = new List<MonthlyEventsPointDto>(12);
        for (var month = 1; month <= 12; month++)
        {
            var exhibitionsCount = grouped
                .Where(x => x.Month == month && x.Type == ExhibitionType.Exhibition)
                .Sum(x => x.Count);
            var conferencesCount = grouped
                .Where(x => x.Month == month && x.Type == ExhibitionType.Conference)
                .Sum(x => x.Count);

            points.Add(new MonthlyEventsPointDto
            {
                Month = month,
                ExhibitionsCount = exhibitionsCount,
                ConferencesCount = conferencesCount,
                TotalCount = exhibitionsCount + conferencesCount
            });
        }

        return points;
    }

    private async Task<IReadOnlyList<BreakdownItemDto>> LoadSectorChartAsync(
        DateOnly yearStart,
        DateOnly yearEnd,
        ExhibitionType? typeFilter,
        string locale,
        CancellationToken cancellationToken)
    {
        var query = _context.ExhibitionSectors
            .AsNoTracking()
            .Where(es => es.Exhibition.Status == ExhibitionStatus.Published &&
                         es.Exhibition.StartDate >= yearStart &&
                         es.Exhibition.StartDate <= yearEnd);

        if (typeFilter.HasValue)
        {
            query = query.Where(es => es.Exhibition.Type == typeFilter.Value);
        }

        var counts = await query
            .GroupBy(es => es.SectorId)
            .Select(g => new { SectorId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        if (counts.Count == 0)
        {
            return Array.Empty<BreakdownItemDto>();
        }

        var sectorIds = counts.Select(c => c.SectorId).ToList();
        var translations = await _context.SectorTranslations
            .AsNoTracking()
            .Where(t => sectorIds.Contains(t.SectorId))
            .Select(t => new { t.SectorId, t.Locale, t.Name })
            .ToListAsync(cancellationToken);

        var transLookup = translations
            .GroupBy(t => t.SectorId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var ranked = counts
            .Select(c =>
            {
                var label = transLookup.TryGetValue(c.SectorId, out var list)
                    ? LocaleHelper.ResolveTranslationOrDefault(list, locale, x => x.Locale, x => !string.IsNullOrWhiteSpace(x.Name)).Translation?.Name ?? c.SectorId.ToString()
                    : c.SectorId.ToString();

                return new BreakdownItemDto
                {
                    Key = c.SectorId.ToString(),
                    Label = label,
                    Count = c.Count,
                    IsOther = false
                };
            })
            .OrderByDescending(x => x.Count)
            .ThenBy(x => x.Label, StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (ranked.Count <= 8)
        {
            return ranked;
        }

        var top8 = ranked.Take(8).ToList();
        var otherCount = ranked.Skip(8).Sum(x => x.Count);
        top8.Add(new BreakdownItemDto
        {
            Key = "other",
            Label = GetOtherLabel(locale),
            Count = otherCount,
            IsOther = true
        });

        return top8;
    }

    private async Task<IReadOnlyList<LocationBreakdownItemDto>> LoadLocationChartAsync(
        DateOnly yearStart,
        DateOnly yearEnd,
        ExhibitionType? typeFilter,
        string locale,
        CancellationToken cancellationToken)
    {
        var query = _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published &&
                        e.StartDate >= yearStart &&
                        e.StartDate <= yearEnd);

        if (typeFilter.HasValue)
        {
            query = query.Where(e => e.Type == typeFilter.Value);
        }

        var venueCounts = await query
            .GroupBy(e => e.VenueId)
            .Select(g => new { VenueId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        if (venueCounts.Count == 0)
        {
            return Array.Empty<LocationBreakdownItemDto>();
        }

        var venueIds = venueCounts.Select(v => v.VenueId).ToList();
        var translations = await _context.VenueTranslations
            .AsNoTracking()
            .Where(vt => venueIds.Contains(vt.VenueId))
            .Select(vt => new { vt.VenueId, vt.Locale, vt.City, vt.Country })
            .ToListAsync(cancellationToken);

        var transLookup = translations
            .GroupBy(t => t.VenueId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var merged = new Dictionary<string, (string City, string Country, int Count)>(StringComparer.OrdinalIgnoreCase);
        foreach (var vc in venueCounts)
        {
            var resolved = transLookup.TryGetValue(vc.VenueId, out var list)
                ? LocaleHelper.ResolveTranslationOrDefault(list, locale, x => x.Locale).Translation
                : null;

            var city = resolved?.City?.Trim() ?? string.Empty;
            var country = resolved?.Country?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(city) && string.IsNullOrWhiteSpace(country))
            {
                city = GetUnknownLocationLabel(locale);
            }

            var normKey = $"{city.ToLowerInvariant()}||{country.ToLowerInvariant()}";
            if (merged.TryGetValue(normKey, out var existing))
            {
                merged[normKey] = (existing.City, existing.Country, existing.Count + vc.Count);
            }
            else
            {
                merged[normKey] = (city, country, vc.Count);
            }
        }

        var ranked = merged.Values
            .Select(x =>
            {
                var label = string.IsNullOrWhiteSpace(x.Country)
                    ? x.City
                    : string.IsNullOrWhiteSpace(x.City)
                        ? x.Country
                        : locale == "ar" ? $"{x.City}، {x.Country}" : $"{x.City}, {x.Country}";

                return new LocationBreakdownItemDto
                {
                    City = x.City,
                    Country = x.Country,
                    Label = label,
                    Count = x.Count,
                    IsOther = false
                };
            })
            .OrderByDescending(x => x.Count)
            .ThenBy(x => x.Label, StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (ranked.Count <= 8)
        {
            return ranked;
        }

        var top8 = ranked.Take(8).ToList();
        var otherCount = ranked.Skip(8).Sum(x => x.Count);
        top8.Add(new LocationBreakdownItemDto
        {
            City = string.Empty,
            Country = string.Empty,
            Label = GetOtherLabel(locale),
            Count = otherCount,
            IsOther = true
        });

        return top8;
    }

    private async Task<NeedsAttentionDto> LoadNeedsAttentionAsync(
        string locale,
        DateTime utcNow,
        DateOnly utcToday,
        CancellationToken cancellationToken)
    {
        // Rule 1: Draft events starting in the next 30 days (timezone-aware using 1-day SQL buffer)
        var draftMinStart = utcToday.AddDays(-1);
        var draftMaxStart = utcToday.AddDays(31);
        var draftCandidates = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Draft &&
                        e.StartDate >= draftMinStart &&
                        e.StartDate <= draftMaxStart)
            .OrderBy(e => e.StartDate)
            .Select(e => new
            {
                e.Id,
                e.Type,
                e.StartDate,
                e.TimeZoneId,
                Translations = e.Translations.Select(t => new { t.Locale, t.Name }).ToList()
            })
            .ToListAsync(cancellationToken);

        var draftSoonItems = new List<AttentionItemDto>();
        foreach (var d in draftCandidates)
        {
            var localToday = Exhibition.GetLocalToday(d.TimeZoneId, utcNow);
            var daysUntil = d.StartDate.DayNumber - localToday.DayNumber;
            if (daysUntil >= 0 && daysUntil <= 30)
            {
                draftSoonItems.Add(new AttentionItemDto
                {
                    Id = d.Id,
                    EntityType = d.Type == ExhibitionType.Conference ? "Conference" : "Exhibition",
                    Title = ResolveEventTitle(d.Translations, locale, x => x.Locale, x => x.Name, d.Id),
                    EditUrl = GetEventEditUrl(d.Type, d.Id),
                    Severity = daysUntil <= 7 ? "error" : "warning",
                    StartDate = d.StartDate,
                    DaysUntilStart = daysUntil
                });
            }
        }

        // Rule 2: Non-archived events missing cover image, venue, sector, or any of the 3 translations
        var eventCompletenessRows = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status != ExhibitionStatus.Archived)
            .OrderBy(e => e.StartDate)
            .Select(e => new
            {
                e.Id,
                e.Type,
                e.Status,
                e.StartDate,
                e.CoverImageUrl,
                e.VenueId,
                HasVenue = e.Venue != null,
                HasSector = e.ExhibitionSectors.Any(),
                Translations = e.Translations.Select(t => new { t.Locale, t.Name }).ToList()
            })
            .ToListAsync(cancellationToken);

        var incompleteItems = new List<AttentionItemDto>();
        foreach (var row in eventCompletenessRows)
        {
            var missingFields = new List<string>();
            if (string.IsNullOrWhiteSpace(row.CoverImageUrl)) missingFields.Add("coverImage");
            if (row.VenueId == Guid.Empty || !row.HasVenue) missingFields.Add("venue");
            if (!row.HasSector) missingFields.Add("sector");

            var missingLocales = RequiredLocales
                .Where(reqLoc => !row.Translations.Any(t =>
                    t.Locale.Equals(reqLoc, StringComparison.OrdinalIgnoreCase) &&
                    !string.IsNullOrWhiteSpace(t.Name)))
                .ToList();

            var requiredArMissing = missingLocales.Contains("ar", StringComparer.OrdinalIgnoreCase);

            if (missingFields.Count > 0 || missingLocales.Count > 0)
            {
                incompleteItems.Add(new AttentionItemDto
                {
                    Id = row.Id,
                    EntityType = row.Type == ExhibitionType.Conference ? "Conference" : "Exhibition",
                    Title = ResolveEventTitle(row.Translations, locale, x => x.Locale, x => x.Name, row.Id),
                    EditUrl = GetEventEditUrl(row.Type, row.Id),
                    Severity = requiredArMissing || (row.Status == ExhibitionStatus.Published && missingFields.Count > 0)
                        ? "error"
                        : "warning",
                    StartDate = row.StartDate,
                    MissingFields = missingFields,
                    MissingLocales = missingLocales,
                    RequiredLocaleMissing = requiredArMissing
                });
            }
        }

        // Rule 3: Upcoming published events with no resolved registration WhatsApp number
        var siteWhatsApp = await _context.SiteSettings
            .AsNoTracking()
            .Select(s => s.WhatsAppNumber)
            .FirstOrDefaultAsync(cancellationToken);

        var missingWhatsAppItems = new List<AttentionItemDto>();
        if (string.IsNullOrWhiteSpace(siteWhatsApp))
        {
            var noWaCandidates = await _context.Exhibitions
                .AsNoTracking()
                .Where(e => e.Status == ExhibitionStatus.Published &&
                            e.EndDate >= utcToday.AddDays(-1) &&
                            (e.RegistrationWhatsAppNumber == null || e.RegistrationWhatsAppNumber == ""))
                .OrderBy(e => e.StartDate)
                .Select(e => new
                {
                    e.Id,
                    e.Type,
                    e.StartDate,
                    e.EndDate,
                    e.TimeZoneId,
                    Translations = e.Translations.Select(t => new { t.Locale, t.Name }).ToList()
                })
                .ToListAsync(cancellationToken);

            foreach (var item in noWaCandidates)
            {
                if (Exhibition.CalculateTemporalStatus(item.StartDate, item.EndDate, item.TimeZoneId, utcNow) == TemporalStatus.Upcoming)
                {
                    var localToday = Exhibition.GetLocalToday(item.TimeZoneId, utcNow);
                    missingWhatsAppItems.Add(new AttentionItemDto
                    {
                        Id = item.Id,
                        EntityType = item.Type == ExhibitionType.Conference ? "Conference" : "Exhibition",
                        Title = ResolveEventTitle(item.Translations, locale, x => x.Locale, x => x.Name, item.Id),
                        EditUrl = GetEventEditUrl(item.Type, item.Id),
                        SecondaryEditUrl = "/admin/settings",
                        Severity = "warning",
                        StartDate = item.StartDate,
                        DaysUntilStart = item.StartDate.DayNumber - localToday.DayNumber
                    });
                }
            }
        }

        // Rule 4: Home sections / service pages / testimonials / gallery that are visible on the site but empty
        var emptyVisibleItems = await LoadEmptyVisibleContentAsync(locale, cancellationToken);

        var rules = new List<AttentionRuleGroupDto>
        {
            new() { RuleKey = "draft_starting_soon", Count = draftSoonItems.Count, Items = draftSoonItems },
            new() { RuleKey = "incomplete_event", Count = incompleteItems.Count, Items = incompleteItems },
            new() { RuleKey = "missing_whatsapp", Count = missingWhatsAppItems.Count, Items = missingWhatsAppItems },
            new() { RuleKey = "empty_visible_content", Count = emptyVisibleItems.Count, Items = emptyVisibleItems }
        };

        return new NeedsAttentionDto
        {
            TotalCount = rules.Sum(r => r.Count),
            Rules = rules
        };
    }

    private async Task<List<AttentionItemDto>> LoadEmptyVisibleContentAsync(
        string locale,
        CancellationToken cancellationToken)
    {
        var items = new List<AttentionItemDto>();

        var visibleSections = await _context.HomeSectionSettings
            .AsNoTracking()
            .Where(s => s.IsVisible)
            .Select(s => new
            {
                s.Id,
                s.SectionKey,
                Translations = s.Translations.Select(t => new { t.Locale, t.Title }).ToList()
            })
            .ToListAsync(cancellationToken);

        var homeServicesCount = await _context.ServicePages.AsNoTracking().CountAsync(sp => sp.IsPublished && sp.ShowOnHome, cancellationToken);
        var activeTestimonialsCount = await _context.Testimonials.AsNoTracking().CountAsync(t => t.IsActive, cancellationToken);
        var activeGalleryCount = await _context.GalleryImages.AsNoTracking().CountAsync(g => g.IsActive, cancellationToken);
        var visibleStatsCount = await _context.HomeStatItems.AsNoTracking().CountAsync(st => st.IsVisible, cancellationToken);

        foreach (var sec in visibleSections)
        {
            var isEmpty = sec.SectionKey switch
            {
                HomeSectionKey.Services => homeServicesCount == 0,
                HomeSectionKey.Testimonials => activeTestimonialsCount == 0,
                HomeSectionKey.Gallery => activeGalleryCount == 0,
                HomeSectionKey.Stats => visibleStatsCount == 0,
                _ => false
            };

            if (isEmpty)
            {
                var tab = sec.SectionKey switch
                {
                    HomeSectionKey.Services => "services",
                    HomeSectionKey.Testimonials => "testimonials",
                    HomeSectionKey.Gallery => "gallery",
                    HomeSectionKey.Stats => "stats",
                    _ => "hero"
                };

                var title = LocaleHelper.ResolveTranslationOrDefault(
                    sec.Translations,
                    locale,
                    t => t.Locale,
                    t => !string.IsNullOrWhiteSpace(t.Title)).Translation?.Title;

                items.Add(new AttentionItemDto
                {
                    Id = sec.Id,
                    EntityType = "HomeSection",
                    Title = !string.IsNullOrWhiteSpace(title) ? title : sec.SectionKey.ToString(),
                    EditUrl = $"/admin/site-content?tab={tab}",
                    Severity = "warning",
                    DetailCode = $"home_section_empty:{sec.SectionKey.ToString().ToLowerInvariant()}"
                });
            }
        }

        // Visible Home Contact CTA with no title or no benefits
        var ctaRows = await _context.HomeContactCtas
            .AsNoTracking()
            .Where(c => c.IsVisible)
            .Select(c => new
            {
                c.Id,
                HasBenefits = c.Benefits.Any(),
                Translations = c.Translations.Select(t => new { t.Locale, t.Title }).ToList()
            })
            .ToListAsync(cancellationToken);

        foreach (var cta in ctaRows)
        {
            var hasTitle = cta.Translations.Any(t => !string.IsNullOrWhiteSpace(t.Title));
            if (!hasTitle || !cta.HasBenefits)
            {
                var title = LocaleHelper.ResolveTranslationOrDefault(cta.Translations, locale, t => t.Locale).Translation?.Title;
                items.Add(new AttentionItemDto
                {
                    Id = cta.Id,
                    EntityType = "HomeContactCta",
                    Title = !string.IsNullOrWhiteSpace(title) ? title : "Contact CTA",
                    EditUrl = "/admin/site-content?tab=contact-cta",
                    Severity = "warning",
                    DetailCode = !hasTitle ? "cta_missing_title" : "cta_empty_benefits"
                });
            }
        }

        // Published Service Pages that are empty (no intro/description AND no benefits AND no linked exhibitions)
        var publishedServicePages = await _context.ServicePages
            .AsNoTracking()
            .Where(sp => sp.IsPublished)
            .OrderBy(sp => sp.SortOrder)
            .Select(sp => new
            {
                sp.Id,
                sp.Slug,
                HasBenefits = sp.Benefits.Any(),
                HasExhibitions = sp.Exhibitions.Any(),
                Translations = sp.Translations.Select(t => new { t.Locale, t.Title, t.Description, t.Intro }).ToList()
            })
            .ToListAsync(cancellationToken);

        foreach (var sp in publishedServicePages)
        {
            var hasBody = sp.Translations.Any(t => !string.IsNullOrWhiteSpace(t.Description) || !string.IsNullOrWhiteSpace(t.Intro));
            var hasTitle = sp.Translations.Any(t => !string.IsNullOrWhiteSpace(t.Title));
            if (!hasTitle || (!hasBody && !sp.HasBenefits && !sp.HasExhibitions))
            {
                var title = LocaleHelper.ResolveTranslationOrDefault(
                    sp.Translations,
                    locale,
                    t => t.Locale,
                    t => !string.IsNullOrWhiteSpace(t.Title)).Translation?.Title ?? sp.Slug;

                items.Add(new AttentionItemDto
                {
                    Id = sp.Id,
                    EntityType = "ServicePage",
                    Title = title,
                    EditUrl = $"/admin/pages/services/{sp.Id}/edit",
                    Severity = "warning",
                    DetailCode = "service_page_empty"
                });
            }
        }

        // Active Testimonials with no quote text
        var activeTestimonials = await _context.Testimonials
            .AsNoTracking()
            .Where(t => t.IsActive)
            .Select(t => new
            {
                t.Id,
                t.AuthorName,
                Translations = t.Translations.Select(tr => new { tr.Locale, tr.Quote }).ToList()
            })
            .ToListAsync(cancellationToken);

        foreach (var t in activeTestimonials)
        {
            if (!t.Translations.Any(tr => !string.IsNullOrWhiteSpace(tr.Quote)))
            {
                items.Add(new AttentionItemDto
                {
                    Id = t.Id,
                    EntityType = "Testimonial",
                    Title = string.IsNullOrWhiteSpace(t.AuthorName) ? t.Id.ToString() : t.AuthorName,
                    EditUrl = "/admin/site-content?tab=testimonials",
                    Severity = "warning",
                    DetailCode = "testimonial_empty_quote"
                });
            }
        }

        // Active Gallery Images with missing URL or empty AltText
        var activeGallery = await _context.GalleryImages
            .AsNoTracking()
            .Where(g => g.IsActive)
            .Select(g => new
            {
                g.Id,
                g.ImageUrl,
                Translations = g.Translations.Select(tr => new { tr.Locale, tr.AltText }).ToList()
            })
            .ToListAsync(cancellationToken);

        foreach (var g in activeGallery)
        {
            var hasUrl = !string.IsNullOrWhiteSpace(g.ImageUrl);
            var hasAlt = g.Translations.Any(tr => !string.IsNullOrWhiteSpace(tr.AltText));
            if (!hasUrl || !hasAlt)
            {
                items.Add(new AttentionItemDto
                {
                    Id = g.Id,
                    EntityType = "GalleryImage",
                    Title = hasUrl ? Path.GetFileName(g.ImageUrl) : g.Id.ToString(),
                    EditUrl = "/admin/site-content?tab=gallery",
                    Severity = "warning",
                    DetailCode = !hasUrl ? "gallery_missing_image" : "gallery_empty_alt"
                });
            }
        }

        return items;
    }

    private async Task<IReadOnlyList<RecentAuditActivityDto>> LoadRecentAuditAsync(
        string locale,
        CancellationToken cancellationToken)
    {
        var logs = await _context.SecurityAuditLogs
            .AsNoTracking()
            .OrderByDescending(l => l.TimestampUtc)
            .Take(10)
            .Select(l => new
            {
                l.Id,
                l.UserId,
                l.UserEmail,
                l.EventType,
                l.Details,
                l.TimestampUtc
            })
            .ToListAsync(cancellationToken);

        if (logs.Count == 0)
        {
            return Array.Empty<RecentAuditActivityDto>();
        }

        var userIdsToLookup = new HashSet<Guid>();
        var eventIdsToLookup = new HashSet<Guid>();
        var servicePageIdsToLookup = new HashSet<Guid>();
        var legalPageIdsToLookup = new HashSet<Guid>();
        var extractedIds = new Dictionary<Guid, (string Kind, Guid? TargetId, Guid? ActorAdminId)>();

        foreach (var log in logs)
        {
            if (log.UserId.HasValue) userIdsToLookup.Add(log.UserId.Value);

            if (IsExhibitionAudit(log.EventType))
            {
                var id = ExtractFirstGuid(log.Details);
                if (id.HasValue) eventIdsToLookup.Add(id.Value);
                extractedIds[log.Id] = ("Exhibition", id, null);
            }
            else if (IsServicePageAudit(log.EventType))
            {
                var id = ExtractServicePageGuid(log.Details) ?? ExtractFirstGuid(log.Details);
                if (id.HasValue) servicePageIdsToLookup.Add(id.Value);
                extractedIds[log.Id] = ("ServicePage", id, null);
            }
            else if (IsLegalPageAudit(log.EventType))
            {
                var id = ExtractServicePageGuid(log.Details) ?? ExtractFirstGuid(log.Details);
                if (id.HasValue) legalPageIdsToLookup.Add(id.Value);
                extractedIds[log.Id] = ("LegalPage", id, null);
            }
            else if (IsAdminUserActionAudit(log.EventType))
            {
                var actorAdminId = ExtractTrailingAdminGuid(log.Details);
                if (actorAdminId.HasValue) userIdsToLookup.Add(actorAdminId.Value);
                extractedIds[log.Id] = ("User", log.UserId, actorAdminId);
            }
            else
            {
                extractedIds[log.Id] = (ClassifySimpleTarget(log.EventType, log.Details), null, null);
            }
        }

        var usersMap = userIdsToLookup.Count > 0
            ? await _context.Users
                .AsNoTracking()
                .Where(u => userIdsToLookup.Contains(u.Id))
                .Select(u => new UserAuditLookup(u.Id, u.FullName, u.Email))
                .ToDictionaryAsync(u => u.Id, cancellationToken)
            : new Dictionary<Guid, UserAuditLookup>();

        var eventsMap = eventIdsToLookup.Count > 0
            ? await _context.Exhibitions
                .AsNoTracking()
                .Where(e => eventIdsToLookup.Contains(e.Id))
                .Select(e => new
                {
                    e.Id,
                    e.Type,
                    Translations = e.Translations.Select(t => new { t.Locale, t.Name }).ToList()
                })
                .ToDictionaryAsync(e => e.Id, cancellationToken)
            : null;

        var servicePagesMap = servicePageIdsToLookup.Count > 0
            ? await _context.ServicePages
                .AsNoTracking()
                .Where(sp => servicePageIdsToLookup.Contains(sp.Id))
                .Select(sp => new
                {
                    sp.Id,
                    sp.Slug,
                    Translations = sp.Translations.Select(t => new { t.Locale, t.Title }).ToList()
                })
                .ToDictionaryAsync(sp => sp.Id, cancellationToken)
            : null;

        var legalPagesMap = legalPageIdsToLookup.Count > 0
            ? await _context.LegalPages
                .AsNoTracking()
                .Where(lp => legalPageIdsToLookup.Contains(lp.Id))
                .Select(lp => new
                {
                    lp.Id,
                    lp.Slug,
                    Translations = lp.Translations.Select(t => new { t.Locale, t.Title }).ToList()
                })
                .ToDictionaryAsync(lp => lp.Id, cancellationToken)
            : null;

        var result = new List<RecentAuditActivityDto>(logs.Count);
        foreach (var log in logs)
        {
            var (kind, targetId, actorAdminId) = extractedIds[log.Id];

            string actorName;
            if (actorAdminId.HasValue && usersMap.TryGetValue(actorAdminId.Value, out var adminUser))
            {
                actorName = !string.IsNullOrWhiteSpace(adminUser.FullName)
                    ? adminUser.FullName
                    : (adminUser.Email ?? "Admin");
            }
            else if (log.UserId.HasValue && usersMap.TryGetValue(log.UserId.Value, out var actorUser))
            {
                actorName = !string.IsNullOrWhiteSpace(actorUser.FullName)
                    ? actorUser.FullName
                    : (log.UserEmail ?? actorUser.Email ?? "System");
            }
            else
            {
                actorName = !string.IsNullOrWhiteSpace(log.UserEmail) ? log.UserEmail : "System";
            }

            string? targetLabel = null;
            string? targetUrl = null;
            var recordExists = false;
            var resolvedTargetType = kind;

            switch (kind)
            {
                case "Exhibition":
                    if (log.EventType != SecurityEventType.ExhibitionDeleted &&
                        targetId.HasValue &&
                        eventsMap != null &&
                        eventsMap.TryGetValue(targetId.Value, out var ex))
                    {
                        recordExists = true;
                        resolvedTargetType = ex.Type == ExhibitionType.Conference ? "Conference" : "Exhibition";
                        targetLabel = ResolveEventTitle(ex.Translations, locale, x => x.Locale, x => x.Name, ex.Id);
                        targetUrl = GetEventEditUrl(ex.Type, ex.Id);
                    }
                    else
                    {
                        resolvedTargetType = log.Details?.Contains("[Conference]", StringComparison.OrdinalIgnoreCase) == true
                            ? "Conference"
                            : "Exhibition";
                    }
                    break;

                case "ServicePage":
                    if (log.EventType != SecurityEventType.ServicePageDeleted &&
                        targetId.HasValue &&
                        servicePagesMap != null &&
                        servicePagesMap.TryGetValue(targetId.Value, out var sp))
                    {
                        recordExists = true;
                        targetLabel = LocaleHelper.ResolveTranslationOrDefault(
                            sp.Translations,
                            locale,
                            t => t.Locale,
                            t => !string.IsNullOrWhiteSpace(t.Title)).Translation?.Title ?? sp.Slug;
                        targetUrl = $"/admin/pages/services/{sp.Id}/edit";
                    }
                    else
                    {
                        targetLabel = ExtractQuotedSlug(log.Details);
                    }
                    break;

                case "LegalPage":
                    if (log.EventType != SecurityEventType.LegalPageDeleted &&
                        targetId.HasValue &&
                        legalPagesMap != null &&
                        legalPagesMap.TryGetValue(targetId.Value, out var lp))
                    {
                        recordExists = true;
                        targetLabel = LocaleHelper.ResolveTranslationOrDefault(
                            lp.Translations,
                            locale,
                            t => t.Locale,
                            t => !string.IsNullOrWhiteSpace(t.Title)).Translation?.Title ?? lp.Slug;
                        targetUrl = $"/admin/pages/legal/{lp.Id}/edit";
                    }
                    else
                    {
                        targetLabel = ExtractQuotedSlug(log.Details);
                    }
                    break;

                case "User":
                    if (targetId.HasValue && usersMap.TryGetValue(targetId.Value, out var targetUser))
                    {
                        recordExists = true;
                        targetLabel = !string.IsNullOrWhiteSpace(targetUser.FullName) ? targetUser.FullName : targetUser.Email;
                        targetUrl = "/admin/users";
                    }
                    else
                    {
                        targetLabel = log.UserEmail;
                    }
                    break;

                case "AboutPage":
                    recordExists = true;
                    targetUrl = "/admin/pages/about";
                    break;

                case "SiteSettings":
                    recordExists = true;
                    targetUrl = "/admin/settings";
                    break;

                case "HomeServices":
                    recordExists = true;
                    targetUrl = "/admin/site-content?tab=services";
                    break;

                case "HomeTestimonials":
                    recordExists = true;
                    targetUrl = "/admin/site-content?tab=testimonials";
                    break;

                case "HomeGallery":
                    recordExists = true;
                    targetUrl = "/admin/site-content?tab=gallery";
                    break;

                case "HomeStats":
                    recordExists = true;
                    targetUrl = "/admin/site-content?tab=stats";
                    break;

                case "HomeContactCta":
                    recordExists = true;
                    targetUrl = "/admin/site-content?tab=contact-cta";
                    break;
            }

            result.Add(new RecentAuditActivityDto
            {
                Id = log.Id,
                EventType = log.EventType.ToString(),
                Category = GetAuditCategory(log.EventType),
                ActorName = actorName,
                TargetType = resolvedTargetType,
                TargetLabel = targetLabel,
                TargetUrl = targetUrl,
                RecordExists = recordExists,
                TimestampUtc = log.TimestampUtc
            });
        }

        return result;
    }

    private static string ResolveEventTitle<T>(
        IEnumerable<T> translations,
        string locale,
        Func<T, string> localeSelector,
        Func<T, string> nameSelector,
        Guid fallbackId) where T : class
    {
        var match = LocaleHelper.ResolveTranslationOrDefault(
            translations,
            locale,
            localeSelector,
            t => !string.IsNullOrWhiteSpace(nameSelector(t))).Translation;

        if (match != null && !string.IsNullOrWhiteSpace(nameSelector(match)))
        {
            return nameSelector(match);
        }

        return fallbackId.ToString()[..8];
    }

    private static string GetEventEditUrl(ExhibitionType type, Guid id) =>
        type == ExhibitionType.Conference
            ? $"/admin/conferences/{id}/edit"
            : $"/admin/exhibitions/{id}/edit";

    private static string GetOtherLabel(string locale) => locale switch
    {
        "ar" => "أخرى",
        "tr" => "Diğer",
        _ => "Other"
    };

    private static string GetUnknownLocationLabel(string locale) => locale switch
    {
        "ar" => "غير محدد",
        "tr" => "Belirtilmemiş",
        _ => "Unspecified"
    };

    private static bool IsExhibitionAudit(SecurityEventType evt) => evt is
        SecurityEventType.ExhibitionCreated or
        SecurityEventType.ExhibitionUpdated or
        SecurityEventType.ExhibitionPublished or
        SecurityEventType.ExhibitionArchived or
        SecurityEventType.ExhibitionDeleted or
        SecurityEventType.ExhibitionRegistrationWhatsAppUpdated;

    private static bool IsServicePageAudit(SecurityEventType evt) => evt is
        SecurityEventType.ServicePageCreated or
        SecurityEventType.ServicePageUpdated or
        SecurityEventType.ServicePagePublished or
        SecurityEventType.ServicePageUnpublished or
        SecurityEventType.ServicePageDeleted;

    private static bool IsLegalPageAudit(SecurityEventType evt) => evt is
        SecurityEventType.LegalPageCreated or
        SecurityEventType.LegalPageUpdated or
        SecurityEventType.LegalPagePublished or
        SecurityEventType.LegalPageUnpublished or
        SecurityEventType.LegalPageDeleted;

    private static bool IsAdminUserActionAudit(SecurityEventType evt) => evt is
        SecurityEventType.UserInvited or
        SecurityEventType.RoleChanged or
        SecurityEventType.UserActivated or
        SecurityEventType.UserDeactivated;

    private static string ClassifySimpleTarget(SecurityEventType evt, string? details) => evt switch
    {
        SecurityEventType.AboutPageUpdated or SecurityEventType.AboutPagePublished or SecurityEventType.AboutPageUnpublished => "AboutPage",
        SecurityEventType.SiteSettingsUpdated => "SiteSettings",
        SecurityEventType.HomeServicesUpdated => "HomeServices",
        SecurityEventType.HomeTestimonialsUpdated => "HomeTestimonials",
        SecurityEventType.HomeGalleryUpdated => "HomeGallery",
        SecurityEventType.HomeContactCtaUpdated =>
            details != null && details.Contains("Home Stats", StringComparison.OrdinalIgnoreCase)
                ? "HomeStats"
                : "HomeContactCta",
        _ => "Auth"
    };

    private static string GetAuditCategory(SecurityEventType evt)
    {
        if (IsExhibitionAudit(evt) || IsServicePageAudit(evt) || IsLegalPageAudit(evt) || evt is
            SecurityEventType.AboutPageUpdated or
            SecurityEventType.AboutPagePublished or
            SecurityEventType.AboutPageUnpublished or
            SecurityEventType.SiteSettingsUpdated or
            SecurityEventType.HomeServicesUpdated or
            SecurityEventType.HomeTestimonialsUpdated or
            SecurityEventType.HomeGalleryUpdated or
            SecurityEventType.HomeContactCtaUpdated)
        {
            return "content";
        }

        if (IsAdminUserActionAudit(evt) || evt == SecurityEventType.InviteAccepted)
        {
            return "user";
        }

        return "security";
    }

    private static Guid? ExtractFirstGuid(string? details)
    {
        if (string.IsNullOrWhiteSpace(details)) return null;
        var match = GuidRegex().Match(details);
        return match.Success && Guid.TryParse(match.Value, out var guid) ? guid : null;
    }

    private static Guid? ExtractServicePageGuid(string? details)
    {
        if (string.IsNullOrWhiteSpace(details)) return null;
        var match = ServicePageIdRegex().Match(details);
        return match.Success && Guid.TryParse(match.Groups[1].Value, out var guid) ? guid : null;
    }

    private static Guid? ExtractTrailingAdminGuid(string? details)
    {
        if (string.IsNullOrWhiteSpace(details)) return null;
        var match = AdminGuidRegex().Match(details);
        return match.Success && Guid.TryParse(match.Groups[1].Value, out var guid) ? guid : null;
    }

    private static string? ExtractQuotedSlug(string? details)
    {
        if (string.IsNullOrWhiteSpace(details)) return null;
        var match = QuotedTextRegex().Match(details);
        return match.Success ? match.Groups[1].Value : null;
    }

    [GeneratedRegex(@"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")]
    private static partial Regex GuidRegex();

    [GeneratedRegex(@"Id=([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})")]
    private static partial Regex ServicePageIdRegex();

    [GeneratedRegex(@"by admin ([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})")]
    private static partial Regex AdminGuidRegex();

    [GeneratedRegex(@"'([^']+)'")]
    private static partial Regex QuotedTextRegex();

    private sealed record PublishedTemporalProjection(
        Guid Id,
        ExhibitionType Type,
        DateOnly StartDate,
        DateOnly EndDate,
        string TimeZoneId,
        Guid VenueId);

    private sealed record StatusGroupCount(
        ExhibitionType Type,
        ExhibitionStatus Status,
        int Count);

    private sealed record UserAuditLookup(
        Guid Id,
        string FullName,
        string? Email);
}
