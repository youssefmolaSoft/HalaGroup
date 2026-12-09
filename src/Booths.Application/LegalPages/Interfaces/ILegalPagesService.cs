using Booths.Application.LegalPages.Dtos;
using Booths.Domain.Enums;

namespace Booths.Application.LegalPages.Interfaces;

public class UnpublishConfirmationRequiredException : Exception
{
    public string WarningCode { get; }

    public UnpublishConfirmationRequiredException(
        string message,
        string warningCode = "WhatsAppPrivacyUnpublishWarning") : base(message)
    {
        WarningCode = warningCode;
    }
}

public record LegalSanitizationResult(
    string? SanitizedHtml,
    string PlainText,
    bool BecameEmptyAfterSanitization);

public interface ILegalPageHtmlSanitizer
{
    LegalSanitizationResult SanitizeAndInspect(string? rawHtml);
}

public interface ILegalPagesService
{
    Task<IReadOnlyList<PublicLegalNavItemDto>> GetPublicListAsync(
        string locale,
        CancellationToken cancellationToken = default);

    Task<PublicLegalPageDetailDto?> GetPublicBySlugAsync(
        string slug,
        string locale,
        CancellationToken cancellationToken = default);

    Task<PublicLegalPageDetailDto?> GetPublicByKindAsync(
        LegalPageKind kind,
        string locale,
        CancellationToken cancellationToken = default);

    Task<AdminLegalPageListResponseDto> GetAdminListAsync(
        CancellationToken cancellationToken = default);

    Task<AdminLegalPageDetailDto?> GetAdminByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<PublicLegalPageDetailDto?> GetAdminPreviewAsync(
        Guid id,
        string locale,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AdminLegalPageRevisionDto>> GetRevisionsAsync(
        Guid pageId,
        string? locale,
        CancellationToken cancellationToken = default);

    Task<AdminLegalPageDetailDto> CreateAsync(
        SaveLegalPageRequest request,
        bool canPublish,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<AdminLegalPageDetailDto> UpdateAsync(
        Guid id,
        SaveLegalPageRequest request,
        string? ifMatchHeader,
        bool canPublish,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<AdminLegalPageDetailDto> PublishAsync(
        Guid id,
        PublishLegalPageRequest? request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<AdminLegalPageDetailDto> UnpublishAsync(
        Guid id,
        UnpublishLegalPageRequest? request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task DeleteAsync(
        Guid id,
        bool canPublish,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
}
