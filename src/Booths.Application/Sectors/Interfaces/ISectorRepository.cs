using Booths.Domain.Entities;
using Booths.Domain.Enums;

namespace Booths.Application.Sectors.Interfaces;

public interface ISectorRepository
{
    Task<List<Sector>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<(List<Sector> Items, int TotalCount)> GetPagedAsync(
        string? search,
        string? localeFilter,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken = default);
    Task<Sector?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> IsLinkedToAnyEventAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string locale, string slug, Guid? excludeSectorId = null, CancellationToken cancellationToken = default);
    Task<Dictionary<Guid, int>> GetPublishedEventCountsAsync(ExhibitionType type, CancellationToken cancellationToken = default);
    Task AddAsync(Sector sector, CancellationToken cancellationToken = default);
    void AddTranslation(SectorTranslation translation);
    void Update(Sector sector);
    void Delete(Sector sector);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
