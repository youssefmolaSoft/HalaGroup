using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;

namespace Booths.Application.Exhibitions.Interfaces;

public interface IExhibitionService
{
    // Public APIs
    Task<PagedResult<ExhibitionListDto>> GetPublicExhibitionsAsync(ExhibitionFilterParams filters, string locale, CancellationToken cancellationToken = default);
    Task<PublicExhibitionFiltersDto> GetPublicFiltersAsync(string locale, CancellationToken cancellationToken = default);
    Task<ExhibitionDetailDto?> GetPublicExhibitionBySlugAsync(string slug, string locale, CancellationToken cancellationToken = default);
    Task<ExhibitionDetailDto?> GetFeaturedExhibitionAsync(string locale, CancellationToken cancellationToken = default);
    Task<List<ExhibitionListDto>> GetUpcomingExhibitionsAsync(int count, string locale, CancellationToken cancellationToken = default);

    // Admin APIs
    Task<PagedResult<AdminExhibitionListDto>> GetAdminExhibitionsAsync(AdminExhibitionFilterParams filters, string? locale = null, CancellationToken cancellationToken = default);
    Task<AdminExhibitionDetailDto?> GetAdminExhibitionByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Guid> CreateExhibitionAsync(
        CreateExhibitionRequest request,
        Guid? adminUserId = null,
        string? adminEmail = null,
        string ipAddress = "system",
        string userAgent = "system",
        CancellationToken cancellationToken = default);
    Task UpdateExhibitionAsync(
        Guid id,
        UpdateExhibitionRequest request,
        Guid? adminUserId = null,
        string? adminEmail = null,
        string ipAddress = "system",
        string userAgent = "system",
        CancellationToken cancellationToken = default);
    Task DeleteExhibitionAsync(Guid id, CancellationToken cancellationToken = default);
    Task PublishExhibitionAsync(Guid id, CancellationToken cancellationToken = default);
    Task ArchiveExhibitionAsync(Guid id, CancellationToken cancellationToken = default);
}
