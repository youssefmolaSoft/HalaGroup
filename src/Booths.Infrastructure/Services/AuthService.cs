using Booths.Application.Auth.Constants;
using Booths.Application.Auth.Dtos;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Interfaces;
using Booths.Domain.Entities.Identity;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly BoothsDbContext _dbContext;
    private readonly ITokenService _tokenService;
    private readonly ISecurityAuditService _auditService;
    private readonly IEmailSender _emailSender;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        BoothsDbContext dbContext,
        ITokenService _tokenService,
        ISecurityAuditService auditService,
        IEmailSender emailSender)
    {
        _userManager = userManager;
        _dbContext = dbContext;
        this._tokenService = _tokenService;
        _auditService = auditService;
        _emailSender = emailSender;
    }

    public async Task<(AuthResponse Response, string RawRefreshToken)> LoginAsync(
        LoginRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
        {
            await _auditService.LogAsync(
                SecurityEventType.LoginFailed,
                null,
                request.Email,
                ipAddress,
                userAgent,
                "User not found",
                cancellationToken);

            throw new UnauthorizedException("البريد الإلكتروني أو كلمة المرور غير صحيحة");
        }

        if (await _userManager.IsLockedOutAsync(user))
        {
            await _auditService.LogAsync(
                SecurityEventType.LoginFailed,
                user.Id,
                user.Email,
                ipAddress,
                userAgent,
                $"User locked out until {user.LockoutEnd}",
                cancellationToken);

            throw new AccountLockedException(user.LockoutEnd);
        }

        if (!user.IsActive)
        {
            await _auditService.LogAsync(
                SecurityEventType.LoginFailed,
                user.Id,
                user.Email,
                ipAddress,
                userAgent,
                "Inactive user attempt",
                cancellationToken);

            throw new UnauthorizedException("البريد الإلكتروني أو كلمة المرور غير صحيحة");
        }

        var isPasswordValid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!isPasswordValid)
        {
            await _userManager.AccessFailedAsync(user);

            if (await _userManager.IsLockedOutAsync(user))
            {
                await _auditService.LogAsync(
                    SecurityEventType.LoginFailed,
                    user.Id,
                    user.Email,
                    ipAddress,
                    userAgent,
                    "Account locked out after threshold exceeded",
                    cancellationToken);

                throw new AccountLockedException(user.LockoutEnd);
            }

            await _auditService.LogAsync(
                SecurityEventType.LoginFailed,
                user.Id,
                user.Email,
                ipAddress,
                userAgent,
                "Invalid password",
                cancellationToken);

            throw new UnauthorizedException("البريد الإلكتروني أو كلمة المرور غير صحيحة");
        }

        await _userManager.ResetAccessFailedCountAsync(user);

        var roles = await _userManager.GetRolesAsync(user);
        var permissions = roles.SelectMany(Permissions.GetPermissionsForRole).Distinct().ToList();

        var (accessToken, expiresInSeconds) = _tokenService.GenerateAccessToken(user, roles, permissions, out var jwtId);
        var rawRefreshToken = _tokenService.GenerateRefreshToken();

        await _tokenService.CreateRefreshTokenAsync(user.Id, rawRefreshToken, jwtId, ipAddress, userAgent, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.LoginSuccess,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "Login successful",
            cancellationToken);

        var response = new AuthResponse(
            accessToken,
            expiresInSeconds,
            await BuildCurrentUserDtoAsync(user, roles.ToList(), permissions, cancellationToken)
        );

        return (response, rawRefreshToken);
    }

    public async Task<(AuthResponse Response, string NewRawRefreshToken)> RefreshAsync(
        string rawRefreshToken,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            throw new UnauthorizedException("رمز التجديد مطلوب");
        }

        var tokenHash = _tokenService.HashToken(rawRefreshToken);
        var token = await _tokenService.FindTokenByHashAsync(tokenHash, cancellationToken);

        if (token == null || token.IsExpired)
        {
            throw new UnauthorizedException("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً");
        }

        if (token.IsRevoked)
        {
            await _tokenService.RevokeRefreshTokenFamilyAsync(token.FamilyId, "Token reuse detected", cancellationToken);
            await _userManager.UpdateSecurityStampAsync(token.User);

            await _auditService.LogAsync(
                SecurityEventType.TokenReuseDetected,
                token.UserId,
                token.User.Email,
                ipAddress,
                userAgent,
                $"CRITICAL: Reused token with FamilyId {token.FamilyId} detected. Revoked all related tokens.",
                cancellationToken);

            throw new UnauthorizedException("تم اكتشاف محاولة أمنية مريبة. تم إنهاء كافة جلساتك لحماية حسابك.");
        }

        if (!token.User.IsActive)
        {
            throw new UnauthorizedException("تم تعطيل هذا الحساب. يرجى التواصل مع المسؤول.");
        }

        var roles = await _userManager.GetRolesAsync(token.User);
        var permissions = roles.SelectMany(Permissions.GetPermissionsForRole).Distinct().ToList();

        var newRawRefreshToken = _tokenService.GenerateRefreshToken();
        var (newAccessToken, expiresInSeconds) = _tokenService.GenerateAccessToken(token.User, roles, permissions, out var newJwtId);

        await _tokenService.RotateRefreshTokenAsync(token, newRawRefreshToken, newJwtId, ipAddress, userAgent, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.TokenRefreshed,
            token.UserId,
            token.User.Email,
            ipAddress,
            userAgent,
            "Token rotated and refreshed successfully",
            cancellationToken);

        var response = new AuthResponse(
            newAccessToken,
            expiresInSeconds,
            await BuildCurrentUserDtoAsync(token.User, roles.ToList(), permissions, cancellationToken)
        );

        return (response, newRawRefreshToken);
    }

    public async Task LogoutAsync(
        string rawRefreshToken,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            return;
        }

        var tokenHash = _tokenService.HashToken(rawRefreshToken);
        var token = await _tokenService.FindTokenByHashAsync(tokenHash, cancellationToken);

        if (token != null && !token.IsRevoked)
        {
            await _tokenService.RevokeRefreshTokenFamilyAsync(token.FamilyId, "User logged out", cancellationToken);

            await _auditService.LogAsync(
                SecurityEventType.LoggedOut,
                token.UserId,
                token.User.Email,
                ipAddress,
                userAgent,
                "User logged out successfully",
                cancellationToken);
        }
    }

    public async Task LogoutAllAsync(
        Guid userId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null)
        {
            return;
        }

        await _tokenService.RevokeAllUserTokensAsync(userId, "Logout from all devices", cancellationToken);
        await _userManager.UpdateSecurityStampAsync(user);

        await _auditService.LogAsync(
            SecurityEventType.LoggedOutAll,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "User logged out from all active sessions",
            cancellationToken);
    }

    public async Task<CurrentUserDto> GetCurrentUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null || !user.IsActive)
        {
            throw new UnauthorizedException("المستخدم غير موجود أو حسابه غير نشط");
        }

        var roles = await _userManager.GetRolesAsync(user);
        var permissions = roles.SelectMany(Permissions.GetPermissionsForRole).Distinct().ToList();

        return await BuildCurrentUserDtoAsync(user, roles.ToList(), permissions, cancellationToken);
    }

    private async Task<CurrentUserDto> BuildCurrentUserDtoAsync(
        ApplicationUser user,
        IReadOnlyList<string> roles,
        IReadOnlyList<string> permissions,
        CancellationToken cancellationToken)
    {
        var lastLogin = await _dbContext.SecurityAuditLogs
            .AsNoTracking()
            .Where(a => a.UserId == user.Id && a.EventType == SecurityEventType.LoginSuccess)
            .OrderByDescending(a => a.TimestampUtc)
            .Select(a => new { a.TimestampUtc, a.IpAddress, a.UserAgent })
            .FirstOrDefaultAsync(cancellationToken);

        return new CurrentUserDto(
            user.Id,
            user.FullName,
            user.Email!,
            roles,
            permissions,
            user.PhoneNumber,
            user.JobTitle,
            user.AvatarUrl,
            user.AvatarThumbnailUrl,
            user.PreferredLocale,
            user.PreferredTheme,
            user.CreatedAtUtc,
            lastLogin?.TimestampUtc,
            lastLogin?.IpAddress,
            lastLogin?.UserAgent);
    }

    public async Task ForgotPasswordAsync(
        ForgotPasswordRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null || !user.IsActive)
        {
            // Anti-enumeration: Return smoothly without giving clues
            return;
        }

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        var resetLink = $"http://localhost:3000/admin/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={Uri.EscapeDataString(token)}";

        await _emailSender.SendEmailAsync(
            user.Email!,
            "إعادة تعيين كلمة المرور - منصة المعارض",
            $"<p>مرحباً {user.FullName}،</p><p>لقد تم طلب رابط لإعادة تعيين كلمة المرور الخاصة بحسابك:</p><p><a href='{resetLink}'>{resetLink}</a></p><p>إذا لم تكن أنت من طلب ذلك، يرجى تجاهل هذا البريد.</p>",
            cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.PasswordResetRequested,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "Password reset link generated and dispatched",
            cancellationToken);
    }

    public async Task ResetPasswordAsync(
        ResetPasswordRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null || !user.IsActive)
        {
            throw new BusinessRuleException("رمز إعادة التعيين غير صالح أو منتهي الصلاحية");
        }

        var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
        {
            var errors = string.Join(", ", result.Errors.Select(e => e.Description));
            throw new BusinessRuleException($"فشل إعادة تعيين كلمة المرور: {errors}");
        }

        await _tokenService.RevokeAllUserTokensAsync(user.Id, "Password reset completed", cancellationToken);
        await _userManager.UpdateSecurityStampAsync(user);

        await _auditService.LogAsync(
            SecurityEventType.PasswordResetCompleted,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "Password reset completed successfully",
            cancellationToken);
    }

    public async Task AcceptInviteAsync(
        AcceptInviteRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
        {
            throw new BusinessRuleException("رابط الدعوة غير صالح أو منتهي");
        }

        if (user.InviteAcceptedAtUtc != null)
        {
            throw new BusinessRuleException("تم تفعيل هذا الحساب وقبول الدعوة مسبقاً");
        }

        var result = await _userManager.ResetPasswordAsync(user, request.Token, request.Password);
        if (!result.Succeeded)
        {
            var errors = string.Join(", ", result.Errors.Select(e => e.Description));
            throw new BusinessRuleException($"فشل تعيين كلمة المرور: {errors}");
        }

        user.InviteAcceptedAtUtc = DateTime.UtcNow;
        user.EmailConfirmed = true;
        user.IsActive = true;
        if (!string.IsNullOrWhiteSpace(request.FullName))
        {
            user.FullName = request.FullName;
        }

        await _userManager.UpdateAsync(user);
        await _userManager.UpdateSecurityStampAsync(user);

        await _auditService.LogAsync(
            SecurityEventType.InviteAccepted,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "Invite accepted and account initialized",
            cancellationToken);
    }

    public async Task ChangePasswordAsync(
        Guid userId,
        ChangePasswordRequest request,
        string? currentJwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null || !user.IsActive)
        {
            throw new UnauthorizedException("المستخدم غير موجود");
        }

        var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
        {
            var errors = string.Join(", ", result.Errors.Select(e => e.Description));
            throw new BusinessRuleException($"فشل تغيير كلمة المرور: {errors}");
        }

        await _tokenService.RevokeOtherUserTokensAsync(user.Id, currentJwtId, "Password changed", cancellationToken);
        await _userManager.UpdateSecurityStampAsync(user);

        await _auditService.LogAsync(
            SecurityEventType.PasswordChanged,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "Password changed successfully",
            cancellationToken);
    }
}
