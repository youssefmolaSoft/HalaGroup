using Booths.Application.Auth.Dtos;

namespace Booths.Application.Auth.Interfaces;

public interface IAuthService
{
    Task<(AuthResponse Response, string RawRefreshToken)> LoginAsync(
        LoginRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<(AuthResponse Response, string NewRawRefreshToken)> RefreshAsync(
        string rawRefreshToken,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task LogoutAsync(
        string rawRefreshToken,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task LogoutAllAsync(
        Guid userId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task<CurrentUserDto> GetCurrentUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task ForgotPasswordAsync(
        ForgotPasswordRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task ResetPasswordAsync(
        ResetPasswordRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task AcceptInviteAsync(
        AcceptInviteRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task ChangePasswordAsync(
        Guid userId,
        ChangePasswordRequest request,
        string? currentJwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
}
