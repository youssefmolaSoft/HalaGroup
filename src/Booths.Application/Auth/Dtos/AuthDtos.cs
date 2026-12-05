namespace Booths.Application.Auth.Dtos;

public record LoginRequest(string Email, string Password);

public record CurrentUserDto(
    Guid Id,
    string FullName,
    string Email,
    IReadOnlyList<string> Roles,
    IReadOnlyList<string> Permissions,
    string? PhoneNumber = null,
    string? JobTitle = null,
    string? AvatarUrl = null,
    string? AvatarThumbnailUrl = null,
    string? PreferredLocale = null,
    string? PreferredTheme = null,
    DateTime? CreatedAtUtc = null,
    DateTime? LastLoginAtUtc = null,
    string? LastLoginIp = null,
    string? LastLoginUserAgent = null
);

public record AuthResponse(
    string AccessToken,
    int ExpiresInSeconds,
    CurrentUserDto User
);

public record ForgotPasswordRequest(string Email);

public record ResetPasswordRequest(string Email, string Token, string NewPassword);

public record AcceptInviteRequest(string Email, string Token, string Password, string? FullName = null);

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public record InviteUserRequest(string Email, string FullName, string Role, string? Password = null);

public record UpdateUserRoleRequest(string Role);

public record UserListItemDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTime? InvitedAtUtc,
    DateTime? InviteAcceptedAtUtc,
    DateTime CreatedAtUtc,
    string? AvatarUrl = null,
    string? AvatarThumbnailUrl = null
);

public record UpdateMyProfileRequest(string FullName, string? PhoneNumber, string? JobTitle);

public record UpdateMyPreferencesRequest(string PreferredLocale, string PreferredTheme);

public record AvatarUploadResponse(string AvatarUrl, string AvatarThumbnailUrl);

public record UserSessionDto(
    Guid Id,
    string DeviceName,
    string Browser,
    string Os,
    string IpAddress,
    string UserAgent,
    DateTime CreatedAtUtc,
    DateTime LastUsedAtUtc,
    DateTime ExpiresAtUtc,
    bool IsCurrent
);

public record UserActivityDto(
    Guid Id,
    string EventType,
    string IpAddress,
    string UserAgent,
    string? Details,
    DateTime TimestampUtc
);
