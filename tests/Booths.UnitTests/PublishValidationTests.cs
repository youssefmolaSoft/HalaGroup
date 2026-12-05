using Booths.Application.Exhibitions.Validators;
using Booths.Domain.Entities;
using FluentAssertions;
using Xunit;

namespace Booths.UnitTests;

public class PublishValidationTests
{
    [Fact]
    public void HaveArabicAndEnglishPublishingRequirements_WhenBothArAndEnAreComplete_ShouldReturnTrue()
    {
        // Arrange
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "معرض التقنية", ShortDescription = "وصف مختصر للمعرض" },
            new() { Locale = "en", Name = "Tech Expo", ShortDescription = "Short description for expo" },
            new() { Locale = "tr", Name = "Teknoloji Fuari", ShortDescription = "Kisa aciklama" }
        };

        // Act
        var result = PublishExhibitionValidator.HaveArabicAndEnglishPublishingRequirements(translations);

        // Assert
        result.Should().BeTrue();
    }

    [Fact]
    public void HaveArabicAndEnglishPublishingRequirements_WhenArabicIsMissing_ShouldReturnFalse()
    {
        // Arrange
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "en", Name = "Tech Expo", ShortDescription = "Short description for expo" },
            new() { Locale = "tr", Name = "Teknoloji Fuari", ShortDescription = "Kisa aciklama" }
        };

        // Act
        var result = PublishExhibitionValidator.HaveArabicAndEnglishPublishingRequirements(translations);

        // Assert
        result.Should().BeFalse();
    }

    [Fact]
    public void HaveArabicAndEnglishPublishingRequirements_WhenEnglishIsMissing_ShouldReturnFalse()
    {
        // Arrange
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "معرض التقنية", ShortDescription = "وصف مختصر للمعرض" }
        };

        // Act
        var result = PublishExhibitionValidator.HaveArabicAndEnglishPublishingRequirements(translations);

        // Assert
        result.Should().BeFalse();
    }

    [Fact]
    public void HaveArabicAndEnglishPublishingRequirements_WhenShortDescriptionIsEmpty_ShouldReturnFalse()
    {
        // Arrange
        var translations = new List<ExhibitionTranslation>
        {
            new() { Locale = "ar", Name = "معرض التقنية", ShortDescription = "" }, // Empty short description
            new() { Locale = "en", Name = "Tech Expo", ShortDescription = "Valid short description" }
        };

        // Act
        var result = PublishExhibitionValidator.HaveArabicAndEnglishPublishingRequirements(translations);

        // Assert
        result.Should().BeFalse();
    }
}
