using Booths.Application.SiteSettings.Dtos;

namespace Booths.Application.SiteSettings.Interfaces;

public interface ISiteSettingsService
{
    Task<PublicSiteSettingsDto> GetPublicAsync(string locale, CancellationToken cancellationToken = default);
    Task<AdminSiteSettingsDto> GetAdminAsync(CancellationToken cancellationToken = default);

    Task<AdminSiteSettingsDto> UpdateAsync(
        UpdateSiteSettingsRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<string?> GetEffectiveWhatsAppNumberAsync(
        string? exhibitionWhatsAppOverride = null,
        CancellationToken cancellationToken = default);
}
