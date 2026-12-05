using Booths.Domain.Entities;

namespace Booths.Application.Venues.Interfaces;

public interface IVenueRepository
{
    Task<List<Venue>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<Venue?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> IsLinkedToAnyEventAsync(Guid id, CancellationToken cancellationToken = default);
    Task AddAsync(Venue venue, CancellationToken cancellationToken = default);
    void Update(Venue venue);
    void Delete(Venue venue);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
