using Booths.Domain.Enums;

namespace Booths.Application.SiteSettings.Helpers;

public static class SocialUrlValidator
{
    private static readonly IReadOnlyDictionary<SocialPlatform, HashSet<string>> AllowedHostsByPlatform =
        new Dictionary<SocialPlatform, HashSet<string>>
        {
            [SocialPlatform.Facebook] = new(StringComparer.OrdinalIgnoreCase)
            {
                "facebook.com", "www.facebook.com", "m.facebook.com", "fb.com", "www.fb.com"
            },
            [SocialPlatform.Instagram] = new(StringComparer.OrdinalIgnoreCase)
            {
                "instagram.com", "www.instagram.com"
            },
            [SocialPlatform.LinkedIn] = new(StringComparer.OrdinalIgnoreCase)
            {
                "linkedin.com", "www.linkedin.com"
            },
            [SocialPlatform.YouTube] = new(StringComparer.OrdinalIgnoreCase)
            {
                "youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"
            },
            [SocialPlatform.X] = new(StringComparer.OrdinalIgnoreCase)
            {
                "x.com", "www.x.com", "twitter.com", "www.twitter.com"
            },
            [SocialPlatform.TikTok] = new(StringComparer.OrdinalIgnoreCase)
            {
                "tiktok.com", "www.tiktok.com"
            },
            [SocialPlatform.Snapchat] = new(StringComparer.OrdinalIgnoreCase)
            {
                "snapchat.com", "www.snapchat.com"
            },
            [SocialPlatform.Telegram] = new(StringComparer.OrdinalIgnoreCase)
            {
                "t.me", "telegram.me", "www.telegram.me"
            },
            [SocialPlatform.Pinterest] = new(StringComparer.OrdinalIgnoreCase)
            {
                "pinterest.com", "www.pinterest.com"
            }
        };

    public static bool TryValidateForPlatform(SocialPlatform platform, string? rawUrl, out string? errorReason)
    {
        errorReason = null;

        if (string.IsNullOrWhiteSpace(rawUrl))
        {
            errorReason = "الرابط مطلوب.";
            return false;
        }

        var trimmed = rawUrl.Trim();
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            errorReason = "يجب أن يكون الرابط كاملاً وصالحاً (https://...).";
            return false;
        }

        if (!string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
        {
            errorReason = "يُسمح فقط بروابط HTTPS الآمنة (https://).";
            return false;
        }

        if (!string.IsNullOrEmpty(uri.UserInfo))
        {
            errorReason = "يُمنع وجود بيانات دخول (user:pass@) داخل الرابط.";
            return false;
        }

        if (!AllowedHostsByPlatform.TryGetValue(platform, out var allowedHosts) ||
            !allowedHosts.Contains(uri.Host))
        {
            errorReason = $"الدومين '{uri.Host}' لا يطابق منصة {platform}.";
            return false;
        }

        return true;
    }

    public static bool IsValidForPlatform(SocialPlatform platform, string? rawUrl)
        => TryValidateForPlatform(platform, rawUrl, out _);
}
