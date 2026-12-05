using System.Text;
using System.Text.RegularExpressions;

namespace Booths.Application.Common.Helpers;

public static class SlugHelper
{
    private static readonly Dictionary<char, string> TurkishReplacements = new()
    {
        { 'ç', "c" }, { 'Ç', "c" },
        { 'ğ', "g" }, { 'Ğ', "g" },
        { 'ı', "i" }, { 'I', "i" }, { 'İ', "i" },
        { 'ö', "o" }, { 'Ö', "o" },
        { 'ş', "s" }, { 'Ş', "s" },
        { 'ü', "u" }, { 'Ü', "u" }
    };

    /// <summary>
    /// Generates a clean, SEO-friendly, URL-safe slug from a title or name in Arabic, English, or Turkish.
    /// </summary>
    /// <param name="text">The raw title/name</param>
    /// <returns>Normalized lowercase slug</returns>
    public static string GenerateSlug(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return string.Empty;

        var sb = new StringBuilder();

        // 1. Turkish transliteration & Arabic normalization
        foreach (var ch in text)
        {
            if (TurkishReplacements.TryGetValue(ch, out var replacement))
            {
                sb.Append(replacement);
            }
            else
            {
                // Strip Arabic Tashkeel (diacritics): \u064B to \u065F and \u0670
                if ((ch >= 0x064B && ch <= 0x065F) || ch == 0x0670)
                {
                    continue;
                }

                // Normalize Alef variants
                if (ch == 'أ' || ch == 'إ' || ch == 'آ' || ch == 'ٱ')
                {
                    sb.Append('ا');
                }
                else if (ch == 'ة')
                {
                    sb.Append('ه');
                }
                else if (ch == 'ى')
                {
                    sb.Append('ي');
                }
                else
                {
                    sb.Append(ch);
                }
            }
        }

        var normalized = sb.ToString().ToLowerInvariant().Trim();

        // Replace whitespace, underscores, slashes, and dots with hyphens
        normalized = Regex.Replace(normalized, @"[\s_\\/.]+", "-");

        // Keep only alphanumeric (a-z, 0-9), hyphens, and Arabic letters (\u0600-\u06FF)
        normalized = Regex.Replace(normalized, @"[^a-z0-9\-\u0600-\u06FF]", "");

        // Collapse multiple hyphens into a single hyphen
        normalized = Regex.Replace(normalized, @"-+", "-");

        // Trim leading and trailing hyphens
        normalized = normalized.Trim('-');

        return normalized;
    }
}
