using System.Text.RegularExpressions;

namespace Booths.Application.Common.Helpers;

public static partial class PhoneHelper
{
    [GeneratedRegex(@"^\+[1-9]\d{6,14}$")]
    private static partial Regex E164Regex();

    public static string? NormalizeToE164(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return null;
        }

        var cleaned = phone.Trim()
            .Replace(" ", "")
            .Replace("-", "")
            .Replace("(", "")
            .Replace(")", "")
            .Replace(".", "");

        if (cleaned.StartsWith("00", StringComparison.Ordinal))
        {
            cleaned = "+" + cleaned[2..];
        }

        return cleaned;
    }

    public static bool IsValidInternationalPhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return true;
        }

        var normalized = NormalizeToE164(phone);
        return normalized != null && normalized.Length <= 20 && E164Regex().IsMatch(normalized);
    }

    public static string? NormalizeToDigitsOnly(string? phone)
    {
        var e164 = NormalizeToE164(phone);
        if (string.IsNullOrWhiteSpace(e164))
        {
            return null;
        }

        return e164.TrimStart('+');
    }
}
