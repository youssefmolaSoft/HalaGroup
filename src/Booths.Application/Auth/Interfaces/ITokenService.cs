using Booths.Domain.Entities.Identity;

namespace Booths.Application.Auth.Interfaces;

public interface ITokenService
{
    (string AccessToken, int ExpiresInSeconds) GenerateAccessToken(
        ApplicationUser user,
        IEnumerable<string> roles,
        IEnumerable<string> permissions,
        out string jwtId);

    string GenerateRefreshToken();

    string HashToken(string token);

    Task<RefreshToken> CreateRefreshTokenAsync(
        Guid userId,
        string rawToken,
        string jwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<RefreshToken?> FindTokenByHashAsync(string tokenHash, CancellationToken cancellationToken = default);

    Task<RefreshToken> RotateRefreshTokenAsync(
        RefreshToken oldToken,
        string newRawToken,
        string newJwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task RevokeRefreshTokenFamilyAsync(Guid familyId, string reason, CancellationToken cancellationToken = default);

    Task RevokeAllUserTokensAsync(Guid userId, string reason, CancellationToken cancellationToken = default);

    Task RevokeOtherUserTokensAsync(Guid userId, string? keepJwtId, string reason, CancellationToken cancellationToken = default);
}
