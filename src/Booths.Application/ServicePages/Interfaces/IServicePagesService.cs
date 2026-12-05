using Booths.Application.ServicePages.Dtos;

namespace Booths.Application.ServicePages.Interfaces;

public interface IServicePagesService
{
    Task<IReadOnlyList<PublicServiceListItemDto>> GetPublicListAsync(
        string locale,
        CancellationToken cancellationToken = default);

    Task<PublicServiceDetailDto?> GetPublicBySlugAsync(
        string slug,
        string locale,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AdminServicePageListItemDto>> GetAdminListAsync(
        CancellationToken cancellationToken = default);

    Task<AdminServicePageDetailDto?> GetAdminByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<AdminServicePageDetailDto> CreateAsync(
        SaveServicePageRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<AdminServicePageDetailDto> UpdateAsync(
        Guid id,
        SaveServicePageRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task DeleteAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task ReorderAsync(
        ReorderServicePagesRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<UploadServiceCoverResponse> UploadCoverAsync(
        Guid id,
        Stream fileStream,
        string originalFileName,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<string> RemoveCoverAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
}
