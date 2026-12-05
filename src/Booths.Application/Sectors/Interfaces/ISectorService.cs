using Booths.Application.Sectors.Dtos;

namespace Booths.Application.Sectors.Interfaces;

public interface ISectorService
{
    Task<IReadOnlyList<SectorDto>> GetSectorsAsync(string? locale = null, CancellationToken cancellationToken = default);
    Task<SectorDto?> GetSectorByIdAsync(Guid id, string? locale = null, CancellationToken cancellationToken = default);
    Task<SectorDto> CreateSectorAsync(CreateSectorRequest request, CancellationToken cancellationToken = default);
    Task<SectorDto> UpdateSectorAsync(Guid id, UpdateSectorRequest request, CancellationToken cancellationToken = default);
    Task DeleteSectorAsync(Guid id, CancellationToken cancellationToken = default);
}
