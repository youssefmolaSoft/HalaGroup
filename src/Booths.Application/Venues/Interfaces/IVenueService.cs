using Booths.Application.Common.Models;
using Booths.Application.Venues.Dtos;

namespace Booths.Application.Venues.Interfaces;

public interface IVenueService
{
    Task<IReadOnlyList<VenueDto>> GetVenuesAsync(string? locale = null, CancellationToken cancellationToken = default);
    Task<PagedResult<VenueDto>> GetPagedVenuesAsync(
        string? search = null,
        string? country = null,
        string? city = null,
        string? locale = null,
        int pageNumber = 1,
        int pageSize = 10,
        CancellationToken cancellationToken = default);
    Task<VenueFilterOptionsDto> GetFilterOptionsAsync(
        string? locale = null,
        string? country = null,
        CancellationToken cancellationToken = default);
    Task<VenueDto?> GetVenueByIdAsync(Guid id, string? locale = null, CancellationToken cancellationToken = default);
    Task<VenueDto> CreateVenueAsync(CreateVenueRequest request, CancellationToken cancellationToken = default);
    Task<VenueDto> UpdateVenueAsync(Guid id, UpdateVenueRequest request, CancellationToken cancellationToken = default);
    Task DeleteVenueAsync(Guid id, CancellationToken cancellationToken = default);
}
