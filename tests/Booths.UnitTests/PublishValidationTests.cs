using Booths.Application.Exhibitions.Validators;
using Booths.Domain.Entities;
using FluentAssertions;
using Xunit;

namespace Booths.UnitTests;

public class PublishValidationTests
{
    [Fact]
    public void HaveArabicPublishingRequirements_WhenBothArAndEnAreComplete_ShouldReturnTrue()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "معرض التقنية", ShortDescription = "وصف مختصر للمعرض" },
            new() { Locale = "en", Name = "Tech Expo", ShortDescription = "Short description for expo" },
            new() { Locale = "tr", Name = "Teknoloji Fuari", ShortDescription = "Kisa aciklama" }
        };

        var result = PublishExhibitionValidator.HaveArabicPublishingRequirements(translations);
        result.Should().BeTrue();
    }

    [Fact]
    public void HaveArabicPublishingRequirements_WhenArabicIsMissing_ShouldReturnFalse()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "en", Name = "Tech Expo", ShortDescription = "Short description for expo" },
            new() { Locale = "tr", Name = "Teknoloji Fuari", ShortDescription = "Kisa aciklama" }
        };

        var result = PublishExhibitionValidator.HaveArabicPublishingRequirements(translations);
        result.Should().BeFalse();
    }

    [Fact]
    public void HaveArabicPublishingRequirements_WhenEnglishIsMissing_ShouldReturnTrue()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "معرض التقنية", ShortDescription = "وصف مختصر للمعرض" }
        };

        var result = PublishExhibitionValidator.HaveArabicPublishingRequirements(translations);
        result.Should().BeTrue();
    }

    [Fact]
    public void HaveArabicPublishingRequirements_WhenArabicShortDescriptionIsEmpty_ShouldReturnFalse()
    {
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "معرض التقنية", ShortDescription = "" },
            new() { Locale = "en", Name = "Tech Expo", ShortDescription = "Valid short description" }
        };

        var result = PublishExhibitionValidator.HaveArabicPublishingRequirements(translations);
        result.Should().BeFalse();
    }
}
