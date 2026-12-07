using Booths.Application.Sectors.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Repositories;

public class SectorRepository : ISectorRepository
{
    private readonly BoothsDbContext _context;

    public SectorRepository(BoothsDbContext context)
    {
        _context = context;
    }

    public async Task<List<Sector>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Sectors
            .Include(s => s.Translations)
            .AsNoTracking()
            .ToListAsync(cancellationToken);
    }

    public async Task<(List<Sector> Items, int TotalCount)> GetPagedAsync(
        string? search,
        string? localeFilter,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Sectors
            .Include(s => s.Translations)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(localeFilter))
        {
            var loc = localeFilter.Trim().ToLowerInvariant();
            query = query.Where(s => s.Translations.Any(t => t.Locale == loc));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var q = search.Trim();
            query = query.Where(s => s.Translations.Any(t => t.Name.Contains(q) || t.Slug.Contains(q)));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderBy(s => s.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<Sector?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.Sectors
            .Include(s => s.Translations)
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);
    }

    public async Task<bool> IsLinkedToAnyEventAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.ExhibitionSectors
            .AsNoTracking()
            .AnyAsync(es => es.SectorId == id, cancellationToken);
    }

    public async Task<bool> SlugExistsAsync(string locale, string slug, Guid? excludeSectorId = null, CancellationToken cancellationToken = default)
    {
        var normalizedLocale = locale.Trim().ToLowerInvariant();
        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var query = _context.SectorTranslations
            .AsNoTracking()
            .Where(st => st.Locale == normalizedLocale && st.Slug == normalizedSlug);

        if (excludeSectorId.HasValue)
        {
            query = query.Where(st => st.SectorId != excludeSectorId.Value);
        }

        return await query.AnyAsync(cancellationToken);
    }

    public async Task<Dictionary<Guid, int>> GetPublishedEventCountsAsync(ExhibitionType type, CancellationToken cancellationToken = default)
    {
        return await _context.ExhibitionSectors
            .AsNoTracking()
            .Where(es => es.Exhibition.Status == ExhibitionStatus.Published && es.Exhibition.Type == type)
            .GroupBy(es => es.SectorId)
            .Select(g => new { SectorId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.SectorId, x => x.Count, cancellationToken);
    }

    public async Task AddAsync(Sector sector, CancellationToken cancellationToken = default)
    {
        await _context.Sectors.AddAsync(sector, cancellationToken);
    }

    public void Update(Sector sector)
    {
        _context.Sectors.Update(sector);
    }

    public void Delete(Sector sector)
    {
        _context.Sectors.Remove(sector);
    }

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }
}
