using Booths.Domain.Entities;

namespace Booths.Application.Common.Helpers;

public static class LocaleHelper
{
    public const string PrimaryDefaultLocale = "ar";
    public const string SecondaryFallbackLocale = "en";
    public const string TertiaryFallbackLocale = "tr";

    public static readonly IReadOnlyList<string> SupportedLocales =
        [PrimaryDefaultLocale, SecondaryFallbackLocale, TertiaryFallbackLocale];

    public static readonly IReadOnlyList<string> FallbackChain =
        [PrimaryDefaultLocale, SecondaryFallbackLocale, TertiaryFallbackLocale];

    public static string NormalizeLocale(string? requestedLocale)
    {
        if (string.IsNullOrWhiteSpace(requestedLocale))
        {
            return PrimaryDefaultLocale;
        }

        var normalized = requestedLocale.Trim().ToLowerInvariant();
        if (normalized.StartsWith(SecondaryFallbackLocale, StringComparison.Ordinal))
            return SecondaryFallbackLocale;
        if (normalized.StartsWith(TertiaryFallbackLocale, StringComparison.Ordinal))
            return TertiaryFallbackLocale;
        return PrimaryDefaultLocale;
    }

    public static (T? Translation, string ResolvedLocale) ResolveTranslationOrDefault<T>(
        IEnumerable<T>? translations,
        string? requestedLocale,
        Func<T, string> localeSelector,
        Func<T, bool>? hasContent = null) where T : class
    {
        if (translations == null)
        {
            return (null, PrimaryDefaultLocale);
        }

        var list = translations.ToList();
        if (list.Count == 0)
        {
            return (null, PrimaryDefaultLocale);
        }

        var normalized = NormalizeLocale(requestedLocale);

        // 1. Exact match with requested locale
        var exact = list.FirstOrDefault(t => localeSelector(t).Equals(normalized, StringComparison.OrdinalIgnoreCase));
        if (exact != null && (hasContent == null || hasContent(exact)))
        {
            return (exact, localeSelector(exact));
        }

        // 2. Fallback chain: ar -> en -> tr
        foreach (var fallbackLocale in FallbackChain)
        {
            if (fallbackLocale.Equals(normalized, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            var match = list.FirstOrDefault(t => localeSelector(t).Equals(fallbackLocale, StringComparison.OrdinalIgnoreCase));
            if (match != null && (hasContent == null || hasContent(match)))
            {
                return (match, localeSelector(match));
            }
        }

        // 3. Any available translation (even if partial)
        var any = exact ?? list.First();
        return (any, localeSelector(any));
    }

    public static (T Translation, string ResolvedLocale) ResolveTranslation<T>(
        IEnumerable<T>? translations,
        string? requestedLocale,
        Func<T, string> localeSelector,
        string entityName = "entity",
        Func<T, bool>? hasContent = null) where T : class
    {
        var (resolved, locale) = ResolveTranslationOrDefault(translations, requestedLocale, localeSelector, hasContent);
        if (resolved == null)
        {
            throw new InvalidOperationException($"No translations found for {entityName}.");
        }

        return (resolved, locale);
    }

    public static (ExhibitionTranslation Translation, string ResolvedLocale) ResolveExhibitionTranslation(
        IEnumerable<ExhibitionTranslation>? translations,
        string? requestedLocale) =>
        ResolveTranslation(translations, requestedLocale, t => t.Locale, "exhibition");

    public static (VenueTranslation Translation, string ResolvedLocale) ResolveVenueTranslation(
        IEnumerable<VenueTranslation>? translations,
        string? requestedLocale) =>
        ResolveTranslation(translations, requestedLocale, t => t.Locale, "venue");

    public static (SectorTranslation Translation, string ResolvedLocale) ResolveSectorTranslation(
        IEnumerable<SectorTranslation>? translations,
        string? requestedLocale) =>
        ResolveTranslation(translations, requestedLocale, t => t.Locale, "sector");

    public static (VisitorServiceTranslation Translation, string ResolvedLocale) ResolveVisitorServiceTranslation(
        IEnumerable<VisitorServiceTranslation>? translations,
        string? requestedLocale) =>
        ResolveTranslation(translations, requestedLocale, t => t.Locale, "visitor service");
}
