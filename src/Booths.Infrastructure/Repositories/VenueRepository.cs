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
