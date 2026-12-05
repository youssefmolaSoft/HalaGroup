using Booths.Application.HomeSections.Dtos;

namespace Booths.Application.HomeSections.Interfaces;

public interface IHomeSectionsService
{
    // Public
    Task<PublicHomeSectionsDto> GetPublicSectionsAsync(string locale, CancellationToken cancellationToken = default);
    Task<PublicServicePageDetailDto?> GetPublicServiceBySlugAsync(string slug, string locale, CancellationToken cancellationToken = default);

    // Admin - Services
    Task<AdminHomeServicesSectionDto> GetAdminServicesAsync(CancellationToken cancellationToken = default);
    Task<AdminHomeServicesSectionDto> UpdateServicesAsync(
        UpdateHomeServicesSectionRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    // Admin - Testimonials
    Task<AdminTestimonialsSectionDto> GetAdminTestimonialsAsync(CancellationToken cancellationToken = default);
    Task<AdminSectionMetaDto> UpdateTestimonialsSectionSettingsAsync(
        UpdateSectionSettingsRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
    Task<AdminTestimonialDto> CreateTestimonialAsync(
        UpsertTestimonialRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
    Task<AdminTestimonialDto> UpdateTestimonialAsync(
        Guid id,
        UpsertTestimonialRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
    Task DeleteTestimonialAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
    Task ReorderTestimonialsAsync(
        ReorderItemsRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    // Admin - Gallery
    Task<AdminGallerySectionDto> GetAdminGalleryAsync(CancellationToken cancellationToken = default);
    Task<AdminGallerySectionDto> UpdateGalleryAsync(
        UpdateGallerySectionRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
    Task<AdminGalleryImageDto> AddUploadedGalleryImageAsync(
        string imageUrl,
        string? thumbUrl,
        int width,
        int height,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
    Task DeleteGalleryImageAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    // Admin - Contact CTA
    Task<AdminHomeContactCtaDto> GetAdminContactCtaAsync(CancellationToken cancellationToken = default);
    Task<AdminHomeContactCtaDto> UpdateContactCtaAsync(
        UpdateHomeContactCtaRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    // Admin - Stats
    Task<AdminHomeStatsSectionDto> GetAdminStatsAsync(CancellationToken cancellationToken = default);
    Task<AdminHomeStatsSectionDto> UpdateStatsAsync(
        UpdateHomeStatsSectionRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
}
