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
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Png;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;

namespace Booths.Infrastructure.Services;

public class MeService : IMeService
{
    private const long MaxAvatarSizeBytes = 2 * 1024 * 1024; // 2 MB
    private const int MainAvatarSize = 400;
    private const int ThumbnailAvatarSize = 96;

    private readonly UserManager<ApplicationUser> _userManager;
    private readonly BoothsDbContext _dbContext;
    private readonly ITokenService _tokenService;
    private readonly IFileStorageService _fileStorageService;
    private readonly ISecurityAuditService _auditService;

    public MeService(
        UserManager<ApplicationUser> userManager,
        BoothsDbContext dbContext,
        ITokenService tokenService,
        IFileStorageService fileStorageService,
        ISecurityAuditService auditService)
    {
        _userManager = userManager;
        _dbContext = dbContext;
        _tokenService = tokenService;
        _fileStorageService = fileStorageService;
        _auditService = auditService;
    }

    public async Task<CurrentUserDto> UpdateProfileAsync(
        Guid userId,
        UpdateMyProfileRequest request,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await FindActiveUserOrThrowAsync(userId);

        user.FullName = request.FullName.Trim();
        user.PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim();
        user.JobTitle = string.IsNullOrWhiteSpace(request.JobTitle) ? null : request.JobTitle.Trim();

        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            var errors = string.Join(", ", result.Errors.Select(e => e.Description));
            throw new BusinessRuleException($"تعذر تحديث البيانات الشخصية: {errors}");
        }

        await _auditService.LogAsync(
            SecurityEventType.ProfileUpdated,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "User updated profile details",
            cancellationToken);

        return await BuildCurrentUserDtoAsync(user, cancellationToken);
    }

    public async Task<AvatarUploadResponse> UploadAvatarAsync(
        Guid userId,
        Stream fileStream,
        string fileName,
        long fileLength,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        if (fileLength <= 0)
        {
            throw new BusinessRuleException("يرجى اختيار ملف صورة صالح.");
        }

        if (fileLength > MaxAvatarSizeBytes)
        {
            throw new BusinessRuleException("حجم الصورة يجب ألا يتجاوز 2 ميجابايت.");
        }

        var user = await FindActiveUserOrThrowAsync(userId);

        using var memoryBuffer = new MemoryStream();
        await fileStream.CopyToAsync(memoryBuffer, cancellationToken);
        memoryBuffer.Position = 0;

        SixLabors.ImageSharp.Formats.IImageFormat? detectedFormat;
        try
        {
            detectedFormat = await Image.DetectFormatAsync(memoryBuffer, cancellationToken);
        }
        catch (UnknownImageFormatException)
        {
            detectedFormat = null;
        }

        if (detectedFormat is null ||
            (detectedFormat != JpegFormat.Instance &&
             detectedFormat != PngFormat.Instance &&
             detectedFormat != WebpFormat.Instance))
        {
            throw new BusinessRuleException("صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP.");
        }

        memoryBuffer.Position = 0;
        Image image;
        try
        {
            image = await Image.LoadAsync(memoryBuffer, cancellationToken);
        }
        catch (Exception ex) when (ex is UnknownImageFormatException || ex is InvalidImageContentException)
        {
            throw new BusinessRuleException("تعذر قراءة الصورة، قد يكون الملف تالفاً.");
        }

        using var loadedImage = image;

        // Auto-orient before stripping EXIF so mobile photos remain upright
        loadedImage.Mutate(x => x.AutoOrient());
        loadedImage.Metadata.ExifProfile = null;
        loadedImage.Metadata.XmpProfile = null;
        loadedImage.Metadata.IptcProfile = null;

        using var fullStream = new MemoryStream();
        using (var mainImage = loadedImage.Clone(ctx => ctx.Resize(new ResizeOptions
        {
            Size = new Size(MainAvatarSize, MainAvatarSize),
            Mode = ResizeMode.Crop
        })))
        {
            await mainImage.SaveAsWebpAsync(fullStream, cancellationToken);
        }
        fullStream.Position = 0;

        using var thumbStream = new MemoryStream();
        using (var thumbImage = loadedImage.Clone(ctx => ctx.Resize(new ResizeOptions
        {
            Size = new Size(ThumbnailAvatarSize, ThumbnailAvatarSize),
            Mode = ResizeMode.Crop
        })))
        {
            await thumbImage.SaveAsWebpAsync(thumbStream, cancellationToken);
        }
        thumbStream.Position = 0;

        var oldAvatarUrl = user.AvatarUrl;
        var oldThumbUrl = user.AvatarThumbnailUrl;

        var newAvatarUrl = await _fileStorageService.SaveFileAsync(fullStream, "avatar.webp", "avatars/full", cancellationToken);
        var newThumbUrl = await _fileStorageService.SaveFileAsync(thumbStream, "avatar-thumb.webp", "avatars/thumbs", cancellationToken);

        user.AvatarUrl = newAvatarUrl;
        user.AvatarThumbnailUrl = newThumbUrl;
        await _userManager.UpdateAsync(user);

        await _fileStorageService.DeleteFileAsync(oldAvatarUrl, cancellationToken);
        await _fileStorageService.DeleteFileAsync(oldThumbUrl, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.AvatarUpdated,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "User uploaded new profile avatar",
            cancellationToken);

        return new AvatarUploadResponse(newAvatarUrl, newThumbUrl);
    }

    public async Task DeleteAvatarAsync(
        Guid userId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var user = await FindActiveUserOrThrowAsync(userId);
        var oldAvatarUrl = user.AvatarUrl;
        var oldThumbUrl = user.AvatarThumbnailUrl;

        user.AvatarUrl = null;
        user.AvatarThumbnailUrl = null;
        await _userManager.UpdateAsync(user);

        await _fileStorageService.DeleteFileAsync(oldAvatarUrl, cancellationToken);
        await _fileStorageService.DeleteFileAsync(oldThumbUrl, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.AvatarUpdated,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            "User removed profile avatar",
            cancellationToken);
    }

    public async Task<CurrentUserDto> UpdatePreferencesAsync(
        Guid userId,
        UpdateMyPreferencesRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await FindActiveUserOrThrowAsync(userId);

        user.PreferredLocale = request.PreferredLocale.Trim().ToLowerInvariant();
        user.PreferredTheme = request.PreferredTheme.Trim().ToLowerInvariant();

        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            var errors = string.Join(", ", result.Errors.Select(e => e.Description));
            throw new BusinessRuleException($"تعذر حفظ التفضيلات: {errors}");
        }

        return await BuildCurrentUserDtoAsync(user, cancellationToken);
    }

    public async Task<IReadOnlyList<UserSessionDto>> GetActiveSessionsAsync(
        Guid userId,
        string? currentJwtId,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;

        var tokens = await _dbContext.RefreshTokens
            .AsNoTracking()
            .Where(t => t.UserId == userId && t.RevokedAtUtc == null && t.ExpiresAtUtc > now)
            .OrderByDescending(t => t.LastUsedAtUtc)
            .Select(t => new
            {
                t.Id,
                t.JwtId,
                t.CreatedByIp,
                t.UserAgent,
                t.CreatedAtUtc,
                t.LastUsedAtUtc,
                t.ExpiresAtUtc
            })
            .ToListAsync(cancellationToken);

        return tokens.Select(t =>
        {
            var (browser, os, deviceName) = ParseUserAgent(t.UserAgent);
            var isCurrent = !string.IsNullOrEmpty(currentJwtId) && t.JwtId == currentJwtId;
            return new UserSessionDto(
                t.Id,
                deviceName,
                browser,
                os,
                t.CreatedByIp,
                t.UserAgent,
                t.CreatedAtUtc,
                t.LastUsedAtUtc,
                t.ExpiresAtUtc,
                isCurrent);
        }).ToList();
    }

    public async Task RevokeSessionAsync(
        Guid userId,
        Guid sessionId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        // Strictly scoped to userId from JWT claims to prevent IDOR
        var session = await _dbContext.RefreshTokens
            .FirstOrDefaultAsync(t => t.Id == sessionId && t.UserId == userId && t.RevokedAtUtc == null, cancellationToken);

        if (session == null)
        {
            throw new NotFoundException("الجلسة غير موجودة أو تم إنهاؤها مسبقاً.");
        }

        await _tokenService.RevokeRefreshTokenFamilyAsync(session.FamilyId, "Revoked by user from profile", cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.SessionRevoked,
            userId,
            null,
            ipAddress,
            userAgent,
            $"User revoked session {sessionId}",
            cancellationToken);
    }

    public async Task RevokeOtherSessionsAsync(
        Guid userId,
        string? currentJwtId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        await _tokenService.RevokeOtherUserTokensAsync(userId, currentJwtId, "Revoked other devices by user", cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.SessionRevoked,
            userId,
            null,
            ipAddress,
            userAgent,
            "User revoked all other active sessions",
            cancellationToken);
    }

    public async Task<IReadOnlyList<UserActivityDto>> GetRecentActivityAsync(
        Guid userId,
        int limit = 20,
        CancellationToken cancellationToken = default)
    {
        var take = Math.Clamp(limit, 1, 50);

        return await _dbContext.SecurityAuditLogs
            .AsNoTracking()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.TimestampUtc)
            .Take(take)
            .Select(a => new UserActivityDto(
                a.Id,
                a.EventType.ToString(),
                a.IpAddress,
                a.UserAgent,
                a.Details,
                a.TimestampUtc))
            .ToListAsync(cancellationToken);
    }

    private async Task<ApplicationUser> FindActiveUserOrThrowAsync(Guid userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null || !user.IsActive)
        {
            throw new UnauthorizedException("المستخدم غير موجود أو حسابه غير نشط.");
        }

        return user;
    }

    private async Task<CurrentUserDto> BuildCurrentUserDtoAsync(ApplicationUser user, CancellationToken cancellationToken)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var permissions = roles.SelectMany(Permissions.GetPermissionsForRole).Distinct().ToList();

        var lastLogin = await _dbContext.SecurityAuditLogs
            .AsNoTracking()
            .Where(a => a.UserId == user.Id && a.EventType == SecurityEventType.LoginSuccess)
            .OrderByDescending(a => a.TimestampUtc)
            .Select(a => new { a.TimestampUtc, a.IpAddress, a.UserAgent })
            .FirstOrDefaultAsync(cancellationToken);

        return new CurrentUserDto(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            roles.ToList(),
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

    private static (string Browser, string Os, string DeviceName) ParseUserAgent(string? ua)
    {
        if (string.IsNullOrWhiteSpace(ua))
        {
            return ("Unknown", "Unknown", "Unknown Device");
        }

        var browser =
            ua.Contains("Edg/", StringComparison.OrdinalIgnoreCase) ? "Edge" :
            ua.Contains("OPR/", StringComparison.OrdinalIgnoreCase) || ua.Contains("Opera", StringComparison.OrdinalIgnoreCase) ? "Opera" :
            ua.Contains("Chrome/", StringComparison.OrdinalIgnoreCase) ? "Chrome" :
            ua.Contains("Firefox/", StringComparison.OrdinalIgnoreCase) ? "Firefox" :
            ua.Contains("Safari/", StringComparison.OrdinalIgnoreCase) && !ua.Contains("Chrome/", StringComparison.OrdinalIgnoreCase) ? "Safari" :
            "Browser";

        var os =
            ua.Contains("Windows", StringComparison.OrdinalIgnoreCase) ? "Windows" :
            ua.Contains("Android", StringComparison.OrdinalIgnoreCase) ? "Android" :
            ua.Contains("iPhone", StringComparison.OrdinalIgnoreCase) || ua.Contains("iPad", StringComparison.OrdinalIgnoreCase) ? "iOS" :
            ua.Contains("Mac OS X", StringComparison.OrdinalIgnoreCase) || ua.Contains("Macintosh", StringComparison.OrdinalIgnoreCase) ? "macOS" :
            ua.Contains("Linux", StringComparison.OrdinalIgnoreCase) ? "Linux" :
            "Unknown OS";

        return (browser, os, $"{browser} on {os}");
    }
}
