using System.Globalization;

namespace Booths.Application.SiteSettings.Helpers;

public static class ShareImageValidationHelper
{
    public const int MinWidth = 1200;
    public const int MinHeight = 630;
    public const int MaxWidth = 2400;
    public const int MaxHeight = 1260;
    public const double TargetAspectRatio = 1.91;
    public const double AspectRatioTolerance = 0.10; // Allowed: 1.81 .. 2.01
    public const long MaxFileSizeBytes = 1024 * 1024; // 1 MB hard limit
    public const long WarnFileSizeBytes = 300 * 1024; // 300 KB soft warning

    public sealed record ShareImageValidationResult(
        bool IsValid,
        bool HasSizeWarning,
        string? ErrorMessage,
        string? WarningMessage);

    private static string Lang =>
        CultureInfo.CurrentUICulture.TwoLetterISOLanguageName.ToLowerInvariant() switch
        {
            "en" => "en",
            "tr" => "tr",
            _ => "ar"
        };

    public static ShareImageValidationResult Validate(int width, int height, long fileSizeBytes, string? contentType)
    {
        if (fileSizeBytes <= 0 || fileSizeBytes > MaxFileSizeBytes)
        {
            return new ShareImageValidationResult(false, false, FileTooLargeMessage(), null);
        }

        var normalizedType = (contentType ?? string.Empty).Trim().ToLowerInvariant();
        if (normalizedType != "image/jpeg" && normalizedType != "image/jpg" && normalizedType != "image/png")
        {
            return new ShareImageValidationResult(false, false, InvalidFormatMessage(), null);
        }

        if (width < MinWidth || height < MinHeight)
        {
            return new ShareImageValidationResult(false, false, DimensionsTooSmallMessage(width, height), null);
        }

        if (width > MaxWidth || height > MaxHeight)
        {
            return new ShareImageValidationResult(false, false, DimensionsTooLargeMessage(width, height), null);
        }

        var ratio = (double)width / height;
        if (Math.Abs(ratio - TargetAspectRatio) > AspectRatioTolerance)
        {
            return new ShareImageValidationResult(false, false, AspectRatioInvalidMessage(ratio), null);
        }

        var hasWarning = fileSizeBytes > WarnFileSizeBytes;
        return new ShareImageValidationResult(
            true,
            hasWarning,
            null,
            hasWarning ? FileSizeWarningMessage(fileSizeBytes) : null);
    }

    public static string FileTooLargeMessage() => Lang switch
    {
        "en" => "Share image size cannot exceed 1 MB.",
        "tr" => "Paylaşım görseli boyutu 1 MB'yi aşamaz.",
        _ => "حجم صورة المشاركة يجب ألا يتجاوز 1 ميجابايت."
    };

    public static string InvalidFormatMessage() => Lang switch
    {
        "en" => "Only JPEG or PNG share images are supported (WebP is not used for social previews).",
        "tr" => "Yalnızca JPEG veya PNG paylaşım görselleri desteklenir (sosyal önizlemeler için WebP kullanılmaz).",
        _ => "يُسمح فقط بصور JPEG أو PNG لصورة المشاركة (لا يُستخدم WebP لمعاينات التواصل)."
    };

    public static string DimensionsTooSmallMessage(int w, int h) => Lang switch
    {
        "en" => $"Share image must be at least {MinWidth}x{MinHeight}px (uploaded: {w}x{h}px).",
        "tr" => $"Paylaşım görseli en az {MinWidth}x{MinHeight}px olmalıdır (yüklenen: {w}x{h}px).",
        _ => $"أبعاد صورة المشاركة يجب أن لا تقل عن {MinWidth}×{MinHeight} بكسل (المرفوعة: {w}×{h})."
    };

    public static string DimensionsTooLargeMessage(int w, int h) => Lang switch
    {
        "en" => $"Share image cannot exceed {MaxWidth}x{MaxHeight}px (uploaded: {w}x{h}px).",
        "tr" => $"Paylaşım görseli {MaxWidth}x{MaxHeight}px boyutunu aşamaz (yüklenen: {w}x{h}px).",
        _ => $"أبعاد صورة المشاركة يجب ألا تتجاوز {MaxWidth}×{MaxHeight} بكسل (المرفوعة: {w}×{h})."
    };

    public static string AspectRatioInvalidMessage(double ratio) => Lang switch
    {
        "en" => $"Share image aspect ratio must be near 1.91:1 (±{AspectRatioTolerance:0.00}, actual: {ratio:0.00}:1).",
        "tr" => $"Paylaşım görseli en-boy oranı yaklaşık 1.91:1 olmalıdır (±{AspectRatioTolerance:0.00}, mevcut: {ratio:0.00}:1).",
        _ => $"نسبة أبعاد صورة المشاركة يجب أن تكون قريبة من 1.91:1 (±{AspectRatioTolerance:0.00}، الحالية: {ratio:0.00}:1)."
    };

    public static string FileSizeWarningMessage(long bytes) => Lang switch
    {
        "en" => $"Image is {bytes / 1024} KB (recommended under 300 KB for faster social previews).",
        "tr" => $"Görsel {bytes / 1024} KB boyutunda (daha hızlı önizleme için 300 KB altı önerilir).",
        _ => $"حجم الصورة {bytes / 1024} كيلوبايت (يُفضّل أقل من 300 كيلوبايت لسرعة التحميل)."
    };
}
