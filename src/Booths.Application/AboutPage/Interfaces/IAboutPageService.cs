using Booths.Application.AboutPage.Dtos;

namespace Booths.Application.AboutPage.Interfaces;

public interface IAboutPageService
{
    Task<PublicAboutPageDto?> GetPublicAsync(string locale, CancellationToken cancellationToken = default);
    Task<PublicAboutPageDto> GetPreviewAsync(string locale, CancellationToken cancellationToken = default);
    Task<AdminAboutPageDto> GetAdminAsync(CancellationToken cancellationToken = default);

    Task<AdminAboutPageDto> UpdateAsync(
        UpdateAboutPageRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<AdminAboutPageDto> PublishAsync(
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<AdminAboutPageDto> UnpublishAsync(
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
}
