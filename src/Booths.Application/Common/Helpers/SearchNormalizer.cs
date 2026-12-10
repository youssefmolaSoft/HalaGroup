using System.Globalization;
using System.Text;

namespace Booths.Application.Common.Helpers;

public static class SearchNormalizer
{
    public const int MaxQueryLength = 100;
    public const int MaxTokens = 6;

    public static string Normalize(string? value)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;

        // Enumerating scalars first replaces malformed UTF-16 instead of passing it to Normalize.
        var valid = new StringBuilder(value.Length);
        foreach (var rune in value.EnumerateRunes()) valid.Append(rune.ToString());

        var folded = new StringBuilder(value.Length);
        foreach (var rune in valid.ToString().Normalize(NormalizationForm.FormKC).EnumerateRunes())
        {
            if (Rune.GetUnicodeCategory(rune) == UnicodeCategory.Format ||
                rune.Value is >= 0x064B and <= 0x065F or 0x0670 or >= 0x06D6 and <= 0x06ED or 0x0640 or 'ء')
            {
                continue;
            }

            var mapped = rune.Value switch
            {
                'أ' or 'إ' or 'آ' or 'ٱ' => 'ا',
                'ى' or 'ئ' or 'ی' => 'ي',
                'ة' => 'ه',
                'ؤ' => 'و',
                'ک' => 'ك',
                'İ' or 'I' or 'ı' => 'i',
                >= '٠' and <= '٩' => rune.Value - '٠' + '0',
                >= '۰' and <= '۹' => rune.Value - '۰' + '0',
                _ => rune.Value
            };
            folded.Append(new Rune(mapped).ToString());
        }

        var normalized = new StringBuilder(folded.Length);
        var previousLatin = false;
        var separatorPending = false;
        foreach (var rune in folded.ToString().Normalize(NormalizationForm.FormD).EnumerateRunes())
        {
            var category = Rune.GetUnicodeCategory(rune);
            if (category is UnicodeCategory.NonSpacingMark or UnicodeCategory.SpacingCombiningMark or UnicodeCategory.EnclosingMark)
            {
                if (!previousLatin && !separatorPending) normalized.Append(rune.ToString());
                continue;
            }

            previousLatin = Rune.IsLetter(rune) && rune.Value is
                (>= 0x0041 and <= 0x007A) or (>= 0x00C0 and <= 0x024F) or (>= 0x0250 and <= 0x02AF) or
                (>= 0x1D00 and <= 0x1DBF) or (>= 0x1E00 and <= 0x1EFF) or
                (>= 0x2C60 and <= 0x2C7F) or (>= 0xA720 and <= 0xA7FF) or
                (>= 0xAB30 and <= 0xAB6F) or (>= 0x10780 and <= 0x107BF) or (>= 0x1DF00 and <= 0x1DFFF);

            // Keep LIKE metacharacters as literal searchable characters.
            if (!Rune.IsLetterOrDigit(rune) && rune.Value is not ('%' or '_' or '[' or ']' or '\\'))
            {
                separatorPending = normalized.Length != 0;
                continue;
            }

            if (separatorPending) normalized.Append(' ');
            separatorPending = false;
            normalized.Append(Rune.ToLowerInvariant(rune).ToString());
        }

        return normalized.ToString().Normalize(NormalizationForm.FormC);
    }

    public static string[] Tokenize(string? query) =>
        Normalize(Truncate(query ?? string.Empty, MaxQueryLength))
            .Split(' ', MaxTokens + 1, StringSplitOptions.RemoveEmptyEntries)
            .Take(MaxTokens)
            .ToArray();

    public static string Truncate(string value, int maxLength)
    {
        if (value.Length <= maxLength) return value;
        var length = char.IsHighSurrogate(value[maxLength - 1]) ? maxLength - 1 : maxLength;
        return value[..length];
    }
}
