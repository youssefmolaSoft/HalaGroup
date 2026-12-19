using Booths.Application.Common.Helpers;
using Booths.Application.Venues.Dtos;
using Booths.Application.Venues.Interfaces;
using Booths.Domain.Entities;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Repositories;

public class VenueRepository : IVenueRepository
{
    private readonly BoothsDbContext _context;

    public VenueRepository(BoothsDbContext context)
    {
        _context = context;
    }

    public async Task<List<Venue>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Venues
            .Include(v => v.Translations)
            .AsNoTracking()
            .ToListAsync(cancellationToken);
    }

    public async Task<(List<Venue> Items, int TotalCount)> GetPagedAsync(
        string? search,
        string? country,
        string? city,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Venues
            .Include(v => v.Translations)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(country))
        {
            var co = SearchNormalizer.Normalize(country);
            query = query.Where(v => v.Translations.Any(t => EF.Property<string>(t, SearchTextIndex.Country) == co));
        }

        if (!string.IsNullOrWhiteSpace(city))
        {
            var ci = SearchNormalizer.Normalize(city);
            query = query.Where(v => v.Translations.Any(t => EF.Property<string>(t, SearchTextIndex.City) == ci));
        }

        query = query.MatchSearchText(search);

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderBy(v => v.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<VenueFilterOptionsDto> GetFilterOptionsAsync(
        string? locale,
        string? country,
        CancellationToken cancellationToken = default)
    {
        var normalizedLocale = string.IsNullOrWhiteSpace(locale) ? null : locale.Trim().ToLowerInvariant();
        var translationsQuery = _context.VenueTranslations.AsNoTracking();

        if (normalizedLocale != null)
        {
            var hasLocaleRows = await translationsQuery.AnyAsync(t => t.Locale == normalizedLocale, cancellationToken);
            if (hasLocaleRows)
            {
                translationsQuery = translationsQuery.Where(t => t.Locale == normalizedLocale);
            }
        }

        var countries = await translationsQuery
            .Where(t => t.Country != null && t.Country != "")
            .Select(t => t.Country.Trim())
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync(cancellationToken);

        var citiesQuery = translationsQuery;
        if (!string.IsNullOrWhiteSpace(country))
        {
            var co = SearchNormalizer.Normalize(country);
            citiesQuery = citiesQuery.Where(t => EF.Property<string>(t, SearchTextIndex.Country) == co);
        }

        var cities = await citiesQuery
            .Where(t => t.City != null && t.City != "")
            .Select(t => t.City.Trim())
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync(cancellationToken);

        return new VenueFilterOptionsDto(countries, cities);
    }

    public async Task<Venue?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.Venues
            .Include(v => v.Translations)
            .FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
    }

    public async Task<bool> IsLinkedToAnyEventAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.Exhibitions
            .AsNoTracking()
            .AnyAsync(e => e.VenueId == id, cancellationToken);
    }

    public async Task AddAsync(Venue venue, CancellationToken cancellationToken = default)
    {
        await _context.Venues.AddAsync(venue, cancellationToken);
    }

    public void AddTranslation(VenueTranslation translation)
    {
        _context.VenueTranslations.Add(translation);
    }

    public void Update(Venue venue)
    {
        _context.Venues.Update(venue);
    }

    public void Delete(Venue venue)
    {
        _context.Venues.Remove(venue);
    }

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }
}
