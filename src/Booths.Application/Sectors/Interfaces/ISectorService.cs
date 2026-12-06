using Booths.Application.Common.Models;
using Booths.Application.Sectors.Dtos;
using Booths.Domain.Enums;

namespace Booths.Application.Sectors.Interfaces;

public interface ISectorService
{
    Task<IReadOnlyList<SectorDto>> GetSectorsAsync(
        string? locale = null,
        ExhibitionType? type = null,
        bool onlyWithEvents = false,
        CancellationToken cancellationToken = default);
    Task<PagedResult<SectorDto>> GetPagedSectorsAsync(
        string? search = null,
        string? localeFilter = null,
        string? locale = null,
        int pageNumber = 1,
        int pageSize = 10,
        CancellationToken cancellationToken = default);
    Task<SectorDto?> GetSectorByIdAsync(Guid id, string? locale = null, CancellationToken cancellationToken = default);
    Task<SectorDto> CreateSectorAsync(CreateSectorRequest request, CancellationToken cancellationToken = default);
    Task<SectorDto> UpdateSectorAsync(Guid id, UpdateSectorRequest request, CancellationToken cancellationToken = default);
    Task DeleteSectorAsync(Guid id, CancellationToken cancellationToken = default);
}
