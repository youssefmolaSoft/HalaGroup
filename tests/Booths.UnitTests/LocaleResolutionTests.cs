using Booths.Application.Common.Helpers;
using Booths.Domain.Entities;
using FluentAssertions;
using Xunit;

namespace Booths.UnitTests;

public class LocaleResolutionTests
{
    [Fact]
    public void ResolveExhibitionTranslation_WhenRequestedLocaleMatches_ShouldReturnRequestedTranslation()
    {
        // Arrange
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "المعرض العربي" },
            new() { Locale = "en", Name = "English Expo" },
            new() { Locale = "tr", Name = "Turk Fuari" }
        };

        // Act
        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(translations, "tr");

        // Assert
        resolvedLocale.Should().Be("tr");
        trans.Name.Should().Be("Turk Fuari");
    }

    [Fact]
    public void ResolveExhibitionTranslation_WhenRequestedLocaleIsMissing_ShouldFallbackToArabic()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "المعرض العربي" },
            new() { Locale = "en", Name = "English Expo" }
        };

        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(translations, "tr");

        resolvedLocale.Should().Be("ar");
        trans.Name.Should().Be("المعرض العربي");
    }

    [Fact]
    public void ResolveExhibitionTranslation_WhenRequestedIsNull_ShouldDefaultToArabic()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "en", Name = "English Expo" },
            new() { Locale = "ar", Name = "المعرض العربي" }
        };

        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(translations, null);

        resolvedLocale.Should().Be("ar");
        trans.Name.Should().Be("المعرض العربي");
    }

    [Fact]
    public void ResolveExhibitionTranslation_WhenArabicMissingAndOnlyEnglishExists_ShouldFallbackToEnglish()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "en", Name = "English Only Expo" },
            new() { Locale = "tr", Name = "Turkce Fuar" }
        };

        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(translations, "ar");

        resolvedLocale.Should().Be("en");
        trans.Name.Should().Be("English Only Expo");
    }

    [Fact]
    public void ResolveExhibitionTranslation_WhenArabicAndEnglishMissing_ShouldFallbackToTurkish()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "tr", Name = "Sadece Turkce" }
        };

        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(translations, "ar");

        resolvedLocale.Should().Be("tr");
        trans.Name.Should().Be("Sadece Turkce");
    }
}
