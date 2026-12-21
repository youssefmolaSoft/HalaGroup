using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Repositories;

public class ExhibitionRepository : IExhibitionRepository
{
    private readonly BoothsDbContext _context;
    private readonly TimeProvider _timeProvider;

    public ExhibitionRepository(BoothsDbContext context, TimeProvider? timeProvider = null)
    {
        _context = context;
        _timeProvider = timeProvider ?? TimeProvider.System;
    }

    public async Task<PagedResult<Exhibition>> GetPublicPagedAsync(
        ExhibitionFilterParams filters, 
        CancellationToken cancellationToken = default)
    {
        var eventType = filters.Type ?? ExhibitionType.Exhibition;
        var query = _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published && e.Type == eventType);

        if (filters.SectorId.HasValue)
        {
            query = query.Where(e => e.ExhibitionSectors.Any(es => es.SectorId == filters.SectorId.Value));
        }

        if (!string.IsNullOrWhiteSpace(filters.SectorSlug))
        {
            var sectorSlug = filters.SectorSlug.Trim().ToLowerInvariant();
            query = query.Where(e => e.ExhibitionSectors.Any(es =>
                es.Sector.Translations.Any(st => st.Slug == sectorSlug)));
        }

        if (!string.IsNullOrWhiteSpace(filters.Country))
        {
            var venues = _context.VenueTranslations.MatchSearchText(filters.Country, SearchTextIndex.Country).Select(t => t.VenueId);
            query = query.Where(e => venues.Contains(e.VenueId));
        }

        if (!string.IsNullOrWhiteSpace(filters.City))
        {
            var venues = _context.VenueTranslations.MatchSearchText(filters.City, SearchTextIndex.City).Select(t => t.VenueId);
            query = query.Where(e => venues.Contains(e.VenueId));
        }

        if (filters.Year.HasValue)
        {
            var year = filters.Year.Value;
            query = query.Where(e => e.StartDate.Year == year);
        }

        if (filters.IsFeatured.HasValue)
        {
            query = query.Where(e => e.IsFeatured == filters.IsFeatured.Value);
        }

        if (filters.StartDateFrom.HasValue)
        {
            query = query.Where(e => e.StartDate >= filters.StartDateFrom.Value);
        }

        if (filters.StartDateTo.HasValue)
        {
            query = query.Where(e => e.StartDate <= filters.StartDateTo.Value);
        }

        query = query.MatchSearchText(filters.Search);

        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var isDesc = string.Equals(filters.SortDirection?.Trim(), "desc", StringComparison.OrdinalIgnoreCase);

        if (filters.TemporalStatus.HasValue)
        {
            var orderedQuery = isDesc
                ? query.OrderByDescending(e => e.StartDate).ThenByDescending(e => e.EndDate).ThenBy(e => e.Id)
                : query.OrderBy(e => e.StartDate).ThenBy(e => e.EndDate).ThenBy(e => e.Id);
            var allCandidates = await orderedQuery
                .Include(e => e.Translations)
                .Include(e => e.Venue)
                    .ThenInclude(v => v.Translations)
                .Include(e => e.ExhibitionSectors)
                    .ThenInclude(es => es.Sector)
                        .ThenInclude(s => s.Translations)
                .ToListAsync(cancellationToken);

            var filtered = allCandidates
                .Where(e => e.CalculateTemporalStatus(utcNow) == filters.TemporalStatus.Value)
                .ToList();

            var filteredTotal = filtered.Count;
            var pagedItems = filtered
                .Skip((filters.PageNumber - 1) * filters.PageSize)
                .Take(filters.PageSize)
                .ToList();

            return new PagedResult<Exhibition>(pagedItems, filteredTotal, filters.PageNumber, filters.PageSize);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        IOrderedQueryable<Exhibition> itemsQuery;
        if (isDesc)
        {
            itemsQuery = query
                .OrderByDescending(e => e.StartDate)
                .ThenByDescending(e => e.EndDate)
                .ThenBy(e => e.Id);
        }
        else
        {
            var utcToday = DateOnly.FromDateTime(utcNow);
            var earliestLocalToday = utcToday.AddDays(-1);
            var latestLocalToday = utcToday.AddDays(1);

            var boundaryEvents = await query
                .Where(e => e.EndDate >= earliestLocalToday && e.EndDate <= latestLocalToday)
                .Select(e => new { e.Id, e.StartDate, e.EndDate, e.TimeZoneId })
                .ToListAsync(cancellationToken);

            var boundaryPastIds = boundaryEvents
                .Where(e => Exhibition.CalculateTemporalStatus(e.StartDate, e.EndDate, e.TimeZoneId, utcNow) == TemporalStatus.Past)
                .Select(e => e.Id)
                .ToArray();

            if (boundaryPastIds.Length == 0)
            {
                itemsQuery = query
                    .OrderBy(e => e.EndDate < earliestLocalToday ? 1 : 0)
                    .ThenBy(e => e.EndDate < earliestLocalToday ? DateOnly.MaxValue : e.StartDate)
                    .ThenByDescending(e => e.EndDate < earliestLocalToday ? e.StartDate : DateOnly.MinValue)
                    .ThenBy(e => e.EndDate)
                    .ThenBy(e => e.Id);
            }
            else
            {
                itemsQuery = query
                    .OrderBy(e => (e.EndDate < earliestLocalToday || boundaryPastIds.Contains(e.Id)) ? 1 : 0)
                    .ThenBy(e => (e.EndDate < earliestLocalToday || boundaryPastIds.Contains(e.Id)) ? DateOnly.MaxValue : e.StartDate)
                    .ThenByDescending(e => (e.EndDate < earliestLocalToday || boundaryPastIds.Contains(e.Id)) ? e.StartDate : DateOnly.MinValue)
                    .ThenBy(e => e.EndDate)
                    .ThenBy(e => e.Id);
            }
        }

        var items = await itemsQuery
            .Skip((filters.PageNumber - 1) * filters.PageSize)
            .Take(filters.PageSize)
            .Include(e => e.Translations)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .Include(e => e.ExhibitionSectors)
                .ThenInclude(es => es.Sector)
                    .ThenInclude(s => s.Translations)
            .ToListAsync(cancellationToken);

        return new PagedResult<Exhibition>(items, totalCount, filters.PageNumber, filters.PageSize);
    }

    public async Task<List<Exhibition>> GetPublishedForFiltersAsync(
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        return await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published && e.Type == type)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .Include(e => e.ExhibitionSectors)
                .ThenInclude(es => es.Sector)
                    .ThenInclude(s => s.Translations)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
    }

    public async Task<List<Exhibition>> GetPublishedForSitemapAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published)
            .Include(e => e.Translations)
            .OrderBy(e => e.Type)
            .ThenBy(e => e.StartDate)
            .ToListAsync(cancellationToken);
    }

    public async Task<Exhibition?> GetPublicBySlugAsync(
        string slug, 
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = slug.Trim().ToLowerInvariant();

        return await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published
                     && e.Type == type
                     && e.Translations.Any(t => t.Slug == normalizedSlug))
            .Include(e => e.Translations)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .Include(e => e.ExhibitionSectors)
                .ThenInclude(es => es.Sector)
                    .ThenInclude(s => s.Translations)
            .Include(e => e.ExhibitionVisitorServices)
                .ThenInclude(ev => ev.VisitorService)
                    .ThenInclude(vs => vs.Translations)
            .AsSplitQuery()
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<Exhibition?> GetFeaturedAsync(
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        // Pre-filter in SQL with a 1-day UTC buffer covering all timezones (UTC-12 to UTC+14),
        // then evaluate exact EndDate in each exhibition's own TimeZoneId.
        var minPossibleEndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1));

        var candidates = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published
                     && e.Type == type
                     && e.IsFeatured
                     && e.EndDate >= minPossibleEndDate)
            .OrderBy(e => e.StartDate)
            .Include(e => e.Translations)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .Include(e => e.ExhibitionSectors)
                .ThenInclude(es => es.Sector)
                    .ThenInclude(s => s.Translations)
            .Include(e => e.ExhibitionVisitorServices)
                .ThenInclude(ev => ev.VisitorService)
                    .ThenInclude(vs => vs.Translations)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        return candidates.FirstOrDefault(e => e.CalculateTemporalStatus() != TemporalStatus.Past);
    }

    public async Task<Exhibition?> GetHeroAsync(CancellationToken cancellationToken = default)
    {
        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var selectedHeroId = await _context.SiteHeroSettings
            .AsNoTracking()
            .Select(h => h.HeroExhibitionId)
            .FirstOrDefaultAsync(cancellationToken);

        if (selectedHeroId.HasValue)
        {
            var chosen = await _context.Exhibitions
                .AsNoTracking()
                .Where(e => e.Id == selectedHeroId.Value
                         && e.Status == ExhibitionStatus.Published
                         && e.Type == ExhibitionType.Exhibition)
                .Include(e => e.Translations)
                .Include(e => e.Venue)
                    .ThenInclude(v => v.Translations)
                .Include(e => e.ExhibitionSectors)
                    .ThenInclude(es => es.Sector)
                        .ThenInclude(s => s.Translations)
                .Include(e => e.ExhibitionVisitorServices)
                    .ThenInclude(ev => ev.VisitorService)
                        .ThenInclude(vs => vs.Translations)
                .AsSplitQuery()
                .FirstOrDefaultAsync(cancellationToken);

            if (chosen != null && chosen.CalculateTemporalStatus(utcNow) != TemporalStatus.Past)
            {
                return chosen;
            }
        }

        // Auto fallback: nearest ongoing or upcoming published exhibition (independent of IsFeatured)
        var minPossibleEndDate = DateOnly.FromDateTime(utcNow.AddDays(-1));
        var candidates = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published
                     && e.Type == ExhibitionType.Exhibition
                     && e.EndDate >= minPossibleEndDate)
            .OrderBy(e => e.StartDate)
            .ThenBy(e => e.EndDate)
            .Include(e => e.Translations)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .Include(e => e.ExhibitionSectors)
                .ThenInclude(es => es.Sector)
                    .ThenInclude(s => s.Translations)
            .Include(e => e.ExhibitionVisitorServices)
                .ThenInclude(ev => ev.VisitorService)
                    .ThenInclude(vs => vs.Translations)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        return candidates.FirstOrDefault(e => e.CalculateTemporalStatus(utcNow) != TemporalStatus.Past);
    }

    public async Task<List<Exhibition>> GetUpcomingAsync(
        int count,
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var utcToday = DateOnly.FromDateTime(utcNow);
        var earliestLocalToday = utcToday.AddDays(-1);
        var latestLocalToday = utcToday.AddDays(1);
        var eligible = _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published && e.Type == type && e.EndDate >= earliestLocalToday);

        // Only events ending near the UTC date boundary require a per-event time zone calculation.
        var boundaryEvents = await eligible
            .Where(e => e.EndDate < latestLocalToday)
            .Select(e => new { e.Id, e.StartDate, e.EndDate, e.TimeZoneId })
            .ToListAsync(cancellationToken);
        var completedIds = boundaryEvents
            .Where(e => Exhibition.CalculateTemporalStatus(e.StartDate, e.EndDate, e.TimeZoneId, utcNow) == TemporalStatus.Past)
            .Select(e => e.Id)
            .ToArray();

        if (completedIds.Length != 0)
        {
            eligible = eligible.Where(e => !completedIds.Contains(e.Id));
        }

        return await eligible
            .OrderByDescending(e => e.IsFeatured)
            .ThenBy(e => e.StartDate)
            .ThenBy(e => e.EndDate)
            .ThenBy(e => e.Id)
            .Take(count)
            .Include(e => e.Translations)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .Include(e => e.ExhibitionSectors)
                .ThenInclude(es => es.Sector)
                    .ThenInclude(s => s.Translations)
            .ToListAsync(cancellationToken);
    }

    public async Task<PagedResult<Exhibition>> GetAdminPagedAsync(
        AdminExhibitionFilterParams filters, 
        CancellationToken cancellationToken = default)
    {
        var query = _context.Exhibitions.AsNoTracking();

        if (filters.Type.HasValue)
        {
            query = query.Where(e => e.Type == filters.Type.Value);
        }

        if (filters.Status.HasValue)
        {
            query = query.Where(e => e.Status == filters.Status.Value);
        }

        if (filters.SectorId.HasValue)
        {
            query = query.Where(e => e.ExhibitionSectors.Any(es => es.SectorId == filters.SectorId.Value));
        }

        query = query.MatchSearchText(filters.Search);

        if (!string.IsNullOrWhiteSpace(filters.Country))
        {
            var venues = _context.VenueTranslations.MatchSearchText(filters.Country, SearchTextIndex.Country).Select(t => t.VenueId);
            query = query.Where(e => venues.Contains(e.VenueId));
        }

        if (!string.IsNullOrWhiteSpace(filters.City))
        {
            var venues = _context.VenueTranslations.MatchSearchText(filters.City, SearchTextIndex.City).Select(t => t.VenueId);
            query = query.Where(e => venues.Contains(e.VenueId));
        }

        if (filters.StartDate.HasValue)
        {
            query = query.Where(e => e.StartDate >= filters.StartDate.Value);
        }

        if (filters.EndDate.HasValue)
        {
            query = query.Where(e => e.EndDate <= filters.EndDate.Value);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(e => e.CreatedAtUtc)
            .Skip((filters.PageNumber - 1) * filters.PageSize)
            .Take(filters.PageSize)
            .Include(e => e.Translations)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .ToListAsync(cancellationToken);

        return new PagedResult<Exhibition>(items, totalCount, filters.PageNumber, filters.PageSize);
    }

    public async Task<Exhibition?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.Exhibitions
            .Include(e => e.Translations)
            .Include(e => e.Venue)
                .ThenInclude(v => v.Translations)
            .Include(e => e.ExhibitionSectors)
                .ThenInclude(es => es.Sector)
                    .ThenInclude(s => s.Translations)
            .Include(e => e.ExhibitionVisitorServices)
                .ThenInclude(ev => ev.VisitorService)
                    .ThenInclude(vs => vs.Translations)
            .AsSplitQuery()
            .FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
    }

    public async Task<bool> SlugExistsAsync(
        string locale, 
        string slug, 
        Guid? excludeExhibitionId = null, 
        CancellationToken cancellationToken = default)
    {
        var normalizedLocale = locale.Trim().ToLowerInvariant();
        var normalizedSlug = slug.Trim().ToLowerInvariant();

        var query = _context.ExhibitionTranslations
            .AsNoTracking()
            .Where(t => t.Locale == normalizedLocale && t.Slug == normalizedSlug);

        if (excludeExhibitionId.HasValue)
        {
            query = query.Where(t => t.ExhibitionId != excludeExhibitionId.Value);
        }

        return await query.AnyAsync(cancellationToken);
    }

    public async Task AddAsync(Exhibition exhibition, CancellationToken cancellationToken = default)
    {
        await _context.Exhibitions.AddAsync(exhibition, cancellationToken);
    }

    public void AddTranslation(ExhibitionTranslation translation)
    {
        _context.ExhibitionTranslations.Add(translation);
    }

    public void Update(Exhibition exhibition)
    {
        if (_context.Entry(exhibition).State == EntityState.Detached)
        {
            _context.Exhibitions.Update(exhibition);
        }
    }

    public void Delete(Exhibition exhibition)
    {
        _context.Exhibitions.Remove(exhibition);
    }

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }
}
