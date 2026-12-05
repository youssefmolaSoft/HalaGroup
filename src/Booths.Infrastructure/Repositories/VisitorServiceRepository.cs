using Booths.Application.VisitorServices.Interfaces;
using Booths.Domain.Entities;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Repositories;

public class VisitorServiceRepository : IVisitorServiceRepository
{
    private readonly BoothsDbContext _context;

    public VisitorServiceRepository(BoothsDbContext context)
    {
        _context = context;
    }

    public async Task<List<VisitorService>> GetAllAsync(bool activeOnly = false, CancellationToken cancellationToken = default)
    {
        var query = _context.VisitorServices
            .Include(v => v.Translations)
            .AsNoTracking();

        if (activeOnly)
        {
            query = query.Where(v => v.IsActive);
        }

        return await query
            .OrderBy(v => v.DisplayOrder)
            .ToListAsync(cancellationToken);
    }

    public async Task<VisitorService?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.VisitorServices
            .Include(v => v.Translations)
            .FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
    }

    public async Task<List<VisitorService>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken cancellationToken = default)
    {
        var idList = ids.Distinct().ToList();
        if (idList.Count == 0)
        {
            return new List<VisitorService>();
        }

        return await _context.VisitorServices
            .Include(v => v.Translations)
            .Where(v => idList.Contains(v.Id))
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
    {
        var normalized = slug.Trim().ToLowerInvariant();
        var query = _context.VisitorServices
            .AsNoTracking()
            .Where(v => v.Slug == normalized);

        if (excludeId.HasValue)
        {
            query = query.Where(v => v.Id != excludeId.Value);
        }

        return await query.AnyAsync(cancellationToken);
    }

    public async Task<bool> IsLinkedToAnyExhibitionAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.ExhibitionVisitorServices
            .AsNoTracking()
            .AnyAsync(ev => ev.VisitorServiceId == id, cancellationToken);
    }

    public async Task AddAsync(VisitorService service, CancellationToken cancellationToken = default)
    {
        await _context.VisitorServices.AddAsync(service, cancellationToken);
    }

    public void Update(VisitorService service)
    {
        _context.VisitorServices.Update(service);
    }

    public void Delete(VisitorService service)
    {
        _context.VisitorServices.Remove(service);
    }

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }
}
