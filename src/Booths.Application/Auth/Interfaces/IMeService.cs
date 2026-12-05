using Booths.Application.Auth.Dtos;

namespace Booths.Application.Auth.Interfaces;

public interface IMeService
{
    Task<CurrentUserDto> UpdateProfileAsync(
        Guid userId,
        UpdateMyProfileRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<AvatarUploadResponse> UploadAvatarAsync(
        Guid userId,
        Stream fileStream,
        string fileName,
        long fileLength,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task DeleteAvatarAsync(
        Guid userId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<CurrentUserDto> UpdatePreferencesAsync(
        Guid userId,
        UpdateMyPreferencesRequest request,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<UserSessionDto>> GetActiveSessionsAsync(
        Guid userId,
        string? currentJwtId,
        CancellationToken cancellationToken = default);

    Task RevokeSessionAsync(
        Guid userId,
        Guid sessionId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task RevokeOtherSessionsAsync(
        Guid userId,
        string? currentJwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<UserActivityDto>> GetRecentActivityAsync(
        Guid userId,
        int limit = 20,
        CancellationToken cancellationToken = default);
}
