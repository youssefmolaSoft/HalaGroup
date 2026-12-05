using Booths.Domain.Entities;

namespace Booths.Application.Common.Helpers;

public static class LocaleHelper
{
    public const string DefaultFallbackLocale = "en";
    public const string PrimaryDefaultLocale = "ar";

    public static (ExhibitionTranslation Translation, string ResolvedLocale) ResolveExhibitionTranslation(
        IEnumerable<ExhibitionTranslation>? translations, 
        string? requestedLocale)
    {
        if (translations == null || !translations.Any())
        {
            throw new InvalidOperationException("No translations found for exhibition.");
        }

        var normalized = string.IsNullOrWhiteSpace(requestedLocale) ? PrimaryDefaultLocale : requestedLocale.Trim().ToLowerInvariant();

        // 1. Exact match with requested locale
        var match = translations.FirstOrDefault(t => t.Locale.Equals(normalized, StringComparison.OrdinalIgnoreCase));
        if (match != null)
        {
            return (match, match.Locale);
        }

        // 2. English Fallback
        var enMatch = translations.FirstOrDefault(t => t.Locale.Equals(DefaultFallbackLocale, StringComparison.OrdinalIgnoreCase));
        if (enMatch != null)
        {
            return (enMatch, enMatch.Locale);
        }

        // 3. Arabic Primary Fallback
        var arMatch = translations.FirstOrDefault(t => t.Locale.Equals(PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase));
        if (arMatch != null)
        {
            return (arMatch, arMatch.Locale);
        }

        // 4. Any first translation
        var first = translations.First();
        return (first, first.Locale);
    }

    public static (VenueTranslation Translation, string ResolvedLocale) ResolveVenueTranslation(
        IEnumerable<VenueTranslation>? translations, 
        string? requestedLocale)
    {
        if (translations == null || !translations.Any())
        {
            throw new InvalidOperationException("No translations found for venue.");
        }

        var normalized = string.IsNullOrWhiteSpace(requestedLocale) ? PrimaryDefaultLocale : requestedLocale.Trim().ToLowerInvariant();

        var match = translations.FirstOrDefault(t => t.Locale.Equals(normalized, StringComparison.OrdinalIgnoreCase));
        if (match != null) return (match, match.Locale);

        var enMatch = translations.FirstOrDefault(t => t.Locale.Equals(DefaultFallbackLocale, StringComparison.OrdinalIgnoreCase));
        if (enMatch != null) return (enMatch, enMatch.Locale);

        var arMatch = translations.FirstOrDefault(t => t.Locale.Equals(PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase));
        if (arMatch != null) return (arMatch, arMatch.Locale);

        var first = translations.First();
        return (first, first.Locale);
    }

    public static (SectorTranslation Translation, string ResolvedLocale) ResolveSectorTranslation(
        IEnumerable<SectorTranslation>? translations, 
        string? requestedLocale)
    {
        if (translations == null || !translations.Any())
        {
            throw new InvalidOperationException("No translations found for sector.");
        }

        var normalized = string.IsNullOrWhiteSpace(requestedLocale) ? PrimaryDefaultLocale : requestedLocale.Trim().ToLowerInvariant();

        var match = translations.FirstOrDefault(t => t.Locale.Equals(normalized, StringComparison.OrdinalIgnoreCase));
        if (match != null) return (match, match.Locale);

        var enMatch = translations.FirstOrDefault(t => t.Locale.Equals(DefaultFallbackLocale, StringComparison.OrdinalIgnoreCase));
        if (enMatch != null) return (enMatch, enMatch.Locale);

        var arMatch = translations.FirstOrDefault(t => t.Locale.Equals(PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase));
        if (arMatch != null) return (arMatch, arMatch.Locale);

        var first = translations.First();
        return (first, first.Locale);
    }

    public static (VisitorServiceTranslation Translation, string ResolvedLocale) ResolveVisitorServiceTranslation(
        IEnumerable<VisitorServiceTranslation>? translations,
        string? requestedLocale)
    {
        if (translations == null || !translations.Any())
        {
            throw new InvalidOperationException("No translations found for visitor service.");
        }

        var normalized = string.IsNullOrWhiteSpace(requestedLocale) ? PrimaryDefaultLocale : requestedLocale.Trim().ToLowerInvariant();

        var match = translations.FirstOrDefault(t => t.Locale.Equals(normalized, StringComparison.OrdinalIgnoreCase));
        if (match != null) return (match, match.Locale);

        var enMatch = translations.FirstOrDefault(t => t.Locale.Equals(DefaultFallbackLocale, StringComparison.OrdinalIgnoreCase));
        if (enMatch != null) return (enMatch, enMatch.Locale);

        var arMatch = translations.FirstOrDefault(t => t.Locale.Equals(PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase));
        if (arMatch != null) return (arMatch, arMatch.Locale);

        var first = translations.First();
        return (first, first.Locale);
    }
}
