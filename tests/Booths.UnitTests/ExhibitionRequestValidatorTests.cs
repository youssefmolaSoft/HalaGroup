using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Validators;
using FluentAssertions;
using Xunit;

namespace Booths.UnitTests;

public class ExhibitionRequestValidatorTests
{
    private readonly CreateExhibitionRequestValidator _validator = new();

    [Fact]
    public void Validate_WhenEndDateIsBeforeStartDate_ShouldHaveValidationError()
    {
        // Arrange
        var request = new CreateExhibitionRequest
        {
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 5), // Invalid: EndDate < StartDate
            TimeZoneId = "Europe/Istanbul",
            VenueId = Guid.NewGuid(),
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض", Slug = "expo-ar" }
            }
        };

        // Act
        var result = _validator.Validate(request);

        // Assert
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "EndDate");
    }

    [Fact]
    public void Validate_WhenTimeZoneIsInvalid_ShouldHaveValidationError()
    {
        // Arrange
        var request = new CreateExhibitionRequest
        {
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 15),
            TimeZoneId = "Invalid_TimeZone_Id_123",
            VenueId = Guid.NewGuid(),
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض", Slug = "expo-ar" }
            }
        };

        // Act
        var result = _validator.Validate(request);

        // Assert
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "TimeZoneId");
    }

    [Fact]
    public void Validate_WhenDuplicateLocalesInTranslations_ShouldHaveValidationError()
    {
        // Arrange
        var request = new CreateExhibitionRequest
        {
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 15),
            TimeZoneId = "Europe/Istanbul",
            VenueId = Guid.NewGuid(),
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "en", Name = "Expo 1", Slug = "expo-1" },
                new() { Locale = "en", Name = "Expo 2", Slug = "expo-2" } // Duplicate locale
            }
        };

        // Act
        var result = _validator.Validate(request);

        // Assert
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Translations");
    }

    [Fact]
    public void Validate_WhenRequestIsValid_ShouldPassValidation()
    {
        // Arrange
        var request = new CreateExhibitionRequest
        {
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 15),
            TimeZoneId = "Europe/Istanbul",
            VenueId = Guid.NewGuid(),
            ContactPersonName = "Representative",
            ContactPhone = "0090 555 123 4567",
            RegistrationWhatsAppNumber = "+90 555 987 65 43",
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض", Slug = "expo-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "Expo", Slug = "expo-en", ShortDescription = "Desc" }
            }
        };

        // Act
        var result = _validator.Validate(request);

        // Assert
        result.IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData("05551234567")]
    [InlineData("not-a-phone")]
    [InlineData("+123")]
    [InlineData("905551234567")]
    public void Validate_WhenRegistrationWhatsAppNumberIsInvalid_ShouldHaveValidationError(string badPhone)
    {
        var request = new CreateExhibitionRequest
        {
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 15),
            TimeZoneId = "Europe/Istanbul",
            VenueId = Guid.NewGuid(),
            RegistrationWhatsAppNumber = badPhone,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض", Slug = "expo-ar" }
            }
        };

        var result = _validator.Validate(request);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "RegistrationWhatsAppNumber");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("+90 (555) 123-45 67")]
    [InlineData("00966 50 123 4567")]
    public void Validate_WhenRegistrationWhatsAppNumberIsValidOrEmpty_ShouldPass(string? phone)
    {
        var request = new CreateExhibitionRequest
        {
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 15),
            TimeZoneId = "Europe/Istanbul",
            VenueId = Guid.NewGuid(),
            RegistrationWhatsAppNumber = phone,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض", Slug = "expo-ar" }
            }
        };

        var result = _validator.Validate(request);

        result.IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Validate_WhenSlugIsMissingOrEmpty_ShouldHaveValidationError(string? slug)
    {
        var request = new CreateExhibitionRequest
        {
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 15),
            TimeZoneId = "Europe/Istanbul",
            VenueId = Guid.NewGuid(),
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض", Slug = slug! }
            }
        };

        var result = _validator.Validate(request);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName.EndsWith("Slug"));
    }

    [Fact]
    public void Validate_WhenEventTypeIsInvalidEnum_ShouldHaveValidationError()
    {
        var request = new CreateExhibitionRequest
        {
            Type = (Booths.Domain.Enums.ExhibitionType)9,
            StartDate = new DateOnly(2027, 5, 10),
            EndDate = new DateOnly(2027, 5, 15),
            TimeZoneId = "Europe/Istanbul",
            VenueId = Guid.NewGuid(),
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض", Slug = "expo-ar" }
            }
        };

        var result = _validator.Validate(request);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Type");
    }
}
