using Booths.Application.ServicePages.Dtos;
using Booths.Application.ServicePages.Validators;
using Booths.Domain.Entities;
using FluentAssertions;

namespace Booths.UnitTests;

public class ServicePagesValidatorTests
{
    private readonly SaveServicePageValidator _validator = new();

    private static SaveServicePageRequest CreateValidRequest() => new()
    {
        Slug = "customs-clearance",
        IconKey = "briefcase",
        SortOrder = 1,
        ShowOnHome = true,
        HomeSortOrder = 1,
        IsPublished = false,
        CtaMode = ServicePageCtaMode.WhatsApp,
        Translations = new List<AdminServicePageTranslationDto>
        {
            new() { Locale = "ar", Title = "التخليص الجمركي" },
            new() { Locale = "en", Title = "Customs Clearance" }
        },
        Benefits = new List<AdminServiceBenefitDto>
        {
            new()
            {
                IconKey = "handshake",
                SortOrder = 0,
                Translations = new List<AdminServiceBenefitTranslationDto>
                {
                    new() { Locale = "ar", Title = "سرعة الإنجاز" }
                }
            }
        }
    };

    [Fact]
    public void ValidRequest_ShouldPass()
    {
        var result = _validator.Validate(CreateValidRequest());
        result.IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData("")]
    [InlineData("invalid slug")]
    [InlineData("invalid/slug")]
    [InlineData("-leading-dash")]
    public void InvalidSlug_ShouldFail(string badSlug)
    {
        var req = CreateValidRequest();
        req.Slug = badSlug;
        var result = _validator.Validate(req);
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(SaveServicePageRequest.Slug));
    }

    [Fact]
    public void DisallowedIconKey_OnPageOrBenefit_ShouldFail()
    {
        var req = CreateValidRequest();
        req.IconKey = "https://evil.com/icon.svg";
        var res1 = _validator.Validate(req);
        res1.IsValid.Should().BeFalse();

        var req2 = CreateValidRequest();
        req2.Benefits[0].IconKey = "not-in-allowlist";
        var res2 = _validator.Validate(req2);
        res2.IsValid.Should().BeFalse();
    }

    [Theory]
    [InlineData("http://example.com")]
    [InlineData("javascript:alert(1)")]
    [InlineData("/relative-path")]
    public void CustomCtaUrl_MustBeHttps(string badUrl)
    {
        var req = CreateValidRequest();
        req.CtaMode = ServicePageCtaMode.Custom;
        req.CtaCustomUrl = badUrl;

        var result = _validator.Validate(req);
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(SaveServicePageRequest.CtaCustomUrl));
    }

    [Fact]
    public void MoreThanSixBenefits_ShouldFail()
    {
        var req = CreateValidRequest();
        req.Benefits = Enumerable.Range(0, 7).Select(i => new AdminServiceBenefitDto
        {
            IconKey = "star",
            SortOrder = i,
            Translations = new List<AdminServiceBenefitTranslationDto>
            {
                new() { Locale = "ar", Title = $"ميزة {i}" }
            }
        }).ToList();

        var result = _validator.Validate(req);
        result.IsValid.Should().BeFalse();
    }
}
