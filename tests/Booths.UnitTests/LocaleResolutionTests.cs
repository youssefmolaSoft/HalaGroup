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
    public void ResolveExhibitionTranslation_WhenRequestedLocaleIsMissing_ShouldFallbackToEnglish()
    {
        // Arrange (Turkish missing, French requested)
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "المعرض العربي" },
            new() { Locale = "en", Name = "English Expo" }
        };

        // Act
        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(translations, "fr");

        // Assert
        resolvedLocale.Should().Be("en");
        trans.Name.Should().Be("English Expo");
    }

    [Fact]
    public void ResolveExhibitionTranslation_WhenBothRequestedAndEnglishAreMissing_ShouldFallbackToArabic()
    {
        // Arrange (Only Arabic exists)
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "المعرض العربي" }
        };

        // Act
        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(translations, "tr");

        // Assert
        resolvedLocale.Should().Be("ar");
        trans.Name.Should().Be("المعرض العربي");
    }
}
