using Booths.Application.AboutPage.Dtos;
using Booths.Application.AboutPage.Validators;
using FluentAssertions;

namespace Booths.UnitTests;

public class AboutPageValidatorTests
{
    private readonly UpdateAboutPageValidator _validator = new();

    private static UpdateAboutPageRequest CreateValidBaseRequest() => new()
    {
        RowVersion = "about-v1",
        Translations = new List<AdminAboutPageTranslationDto>
        {
            new() { Locale = "ar", Title = "[TODO: العنوان]", Story = "<p>[TODO: القصة]</p>" },
            new() { Locale = "en", Title = "[TODO: Title]", Story = "<p>[TODO: Story]</p>" },
            new() { Locale = "tr", Title = "[TODO: Baslik]", Story = "<p>[TODO: Hikaye]</p>" }
        }
    };

    [Fact]
    public async Task Validate_MoreThan8Values_ShouldFail()
    {
        var req = CreateValidBaseRequest();
        req.Values = Enumerable.Range(0, 9).Select(i => new UpdateAboutValueItemRequest
        {
            IconKey = "award",
            DisplayOrder = i,
            Translations = new List<AdminAboutValueTranslationDto>
            {
                new() { Locale = "ar", Title = $"قيمة {i}" },
                new() { Locale = "en", Title = $"Value {i}" }
            }
        }).ToList();

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Values");
    }

    [Fact]
    public async Task Validate_Exactly8Values_ShouldPass()
    {
        var req = CreateValidBaseRequest();
        req.Values = Enumerable.Range(0, 8).Select(i => new UpdateAboutValueItemRequest
        {
            IconKey = "award",
            DisplayOrder = i,
            Translations = new List<AdminAboutValueTranslationDto>
            {
                new() { Locale = "ar", Title = $"قيمة {i}" },
                new() { Locale = "en", Title = $"Value {i}" }
            }
        }).ToList();

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_MoreThan24GalleryImages_ShouldFail()
    {
        var req = CreateValidBaseRequest();
        req.Gallery = Enumerable.Range(0, 25).Select(i => new UpdateAboutImageItemRequest
        {
            ImageUrl = $"/uploads/about/gallery/{i}.webp",
            ThumbUrl = $"/uploads/about/gallery/thumbs/{i}.webp",
            Width = 800,
            Height = 600,
            DisplayOrder = i
        }).ToList();

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Gallery");
    }

    [Fact]
    public async Task Validate_InvalidIconKey_ShouldFail()
    {
        var req = CreateValidBaseRequest();
        req.Values.Add(new UpdateAboutValueItemRequest
        {
            IconKey = "not-a-valid-icon",
            DisplayOrder = 0,
            Translations = new List<AdminAboutValueTranslationDto>
            {
                new() { Locale = "ar", Title = "قيمة" }
            }
        });

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
    }
}
