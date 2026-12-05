using Booths.Application.Common.Models;
using Booths.Domain.Entities;

namespace Booths.Application.Exhibitions.Interfaces;

public interface IExhibitionRepository
{
    Task<PagedResult<Exhibition>> GetPublicPagedAsync(ExhibitionFilterParams filters, CancellationToken cancellationToken = default);
    Task<List<Exhibition>> GetPublishedForFiltersAsync(CancellationToken cancellationToken = default);
    Task<Exhibition?> GetPublicBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<Exhibition?> GetFeaturedAsync(CancellationToken cancellationToken = default);
    Task<List<Exhibition>> GetUpcomingAsync(int count, CancellationToken cancellationToken = default);

    Task<PagedResult<Exhibition>> GetAdminPagedAsync(AdminExhibitionFilterParams filters, CancellationToken cancellationToken = default);
    Task<Exhibition?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default);

    Task<bool> SlugExistsAsync(string locale, string slug, Guid? excludeExhibitionId = null, CancellationToken cancellationToken = default);

    Task AddAsync(Exhibition exhibition, CancellationToken cancellationToken = default);
    void Update(Exhibition exhibition);
    void Delete(Exhibition exhibition);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
