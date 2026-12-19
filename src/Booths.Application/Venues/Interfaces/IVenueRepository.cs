using Booths.Application.Venues.Dtos;
using Booths.Domain.Entities;

namespace Booths.Application.Venues.Interfaces;

public interface IVenueRepository
{
    Task<List<Venue>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<(List<Venue> Items, int TotalCount)> GetPagedAsync(
        string? search,
        string? country,
        string? city,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken = default);
    Task<VenueFilterOptionsDto> GetFilterOptionsAsync(
        string? locale,
        string? country,
        CancellationToken cancellationToken = default);
    Task<Venue?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> IsLinkedToAnyEventAsync(Guid id, CancellationToken cancellationToken = default);
    Task AddAsync(Venue venue, CancellationToken cancellationToken = default);
    void AddTranslation(VenueTranslation translation);
    void Update(Venue venue);
    void Delete(Venue venue);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
