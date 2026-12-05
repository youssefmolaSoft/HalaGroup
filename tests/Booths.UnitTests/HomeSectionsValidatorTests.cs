using Booths.Application.HomeSections.Dtos;
using Booths.Application.HomeSections.Validators;
using FluentAssertions;

namespace Booths.UnitTests;

public class HomeSectionsValidatorTests
{
    [Fact]
    public void ServicesValidator_WhenMoreThan4ShowOnHome_ShouldFail()
    {
        var validator = new UpdateHomeServicesSectionValidator();
        var req = new UpdateHomeServicesSectionRequest
        {
            IsVisible = true,
            Translations = new List<AdminSectionTranslationDto>
            {
                new() { Locale = "ar", Title = "خدماتنا" }
            },
            Services = Enumerable.Range(0, 5).Select(i => new UpdateHomeServicePlacementDto
            {
                Id = Guid.NewGuid(),
                ShowOnHome = true,
                HomeSortOrder = i
            }).ToList()
        };

        var result = validator.Validate(req);
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Services");
    }

    [Fact]
    public void TestimonialValidator_WhenQuoteExceeds400OrRatingOutOfRange_ShouldFail()
    {
        var validator = new UpsertTestimonialValidator();
        var req = new UpsertTestimonialRequest
        {
            AuthorName = "Test Author",
            Rating = 6,
            Translations = new List<AdminTestimonialTranslationDto>
            {
                new() { Locale = "ar", Quote = new string('أ', 401) }
            }
        };

        var result = validator.Validate(req);
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Rating");
        result.Errors.Should().Contain(e => e.PropertyName.Contains("Quote"));
    }

    [Fact]
    public void GalleryValidator_WhenActiveImageMissingArabicAltText_OrMoreThan24Active_ShouldFail()
    {
        var validator = new UpdateGallerySectionValidator();
        var req = new UpdateGallerySectionRequest
        {
            IsVisible = true,
            Translations = new List<AdminSectionTranslationDto>
            {
                new() { Locale = "ar", Title = "من معارضنا" }
            },
            Images = Enumerable.Range(0, 25).Select(i => new UpdateGalleryImageItemDto
            {
                Id = Guid.NewGuid(),
                IsActive = true,
                SortOrder = i,
                Translations = new List<AdminGalleryImageTranslationDto>
                {
                    new() { Locale = "ar", AltText = i == 0 ? "" : $"صورة {i}" }
                }
            }).ToList()
        };

        var result = validator.Validate(req);
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Images");
        result.Errors.Should().Contain(e => e.PropertyName.Contains("Translations"));
    }

    [Fact]
    public void ContactCtaValidator_WhenInvalidBenefitIconKeyOrMoreThan4Benefits_ShouldFail()
    {
        var validator = new UpdateHomeContactCtaValidator();
        var req = new UpdateHomeContactCtaRequest
        {
            IsVisible = true,
            Translations = new List<AdminContactCtaTranslationDto>
            {
                new() { Locale = "ar", Title = "عنوان" }
            },
            Benefits = Enumerable.Range(0, 5).Select(i => new AdminContactCtaBenefitDto
            {
                IconKey = i == 0 ? "invalid-icon" : "trending-up",
                SortOrder = i,
                Translations = new List<AdminContactCtaBenefitTranslationDto>
                {
                    new() { Locale = "ar", Title = $"ميزة {i}" }
                }
            }).ToList()
        };

        var result = validator.Validate(req);
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Benefits");
        result.Errors.Should().Contain(e => e.PropertyName.Contains("IconKey"));
    }
}
