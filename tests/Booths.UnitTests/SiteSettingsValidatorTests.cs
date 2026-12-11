using Booths.Application.Common.Helpers;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Validators;
using Booths.Domain.Enums;
using FluentAssertions;

namespace Booths.UnitTests;

public class SiteSettingsValidatorTests
{
    private readonly UpdateSiteSettingsValidator _validator = new();

    private static UpdateSiteSettingsRequest CreateBaseRequest() => new()
    {
        RowVersion = "settings-v1",
        Phone = "+90 555 123 45 67",
        Email = "contact@example.com",
        WhatsAppNumber = "+90 555 987 65 43",
        Translations = new List<AdminSiteSettingsTranslationDto>
        {
            new() { Locale = "ar", Address = "العنوان" },
            new() { Locale = "en", Address = "Address" },
            new() { Locale = "tr", Address = "Adres" }
        }
    };

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("data:text/html,<script>alert(1)</script>")]
    [InlineData("http://instagram.com/halagroup")]
    [InlineData("/instagram.com/halagroup")]
    [InlineData("https://user:pass@instagram.com/halagroup")]
    [InlineData("https://facebook.com/halagroup")]
    [InlineData("https://evil.com/instagram.com/halagroup")]
    [InlineData("https://instagram.com.evil.com/halagroup")]
    public async Task SocialUrl_InvalidSchemeCredentialsOrWrongHost_ShouldFail(string badUrl)
    {
        var req = CreateBaseRequest();
        req.SocialLinks.Add(new AdminSocialLinkDto
        {
            Platform = SocialPlatform.Instagram,
            Url = badUrl,
            DisplayOrder = 0,
            IsActive = true
        });

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName.StartsWith("SocialLinks[0].Url"));
    }

    [Theory]
    [InlineData(SocialPlatform.Facebook, "https://www.facebook.com/halagroup")]
    [InlineData(SocialPlatform.Instagram, "https://instagram.com/halagroup")]
    [InlineData(SocialPlatform.LinkedIn, "https://www.linkedin.com/company/halagroup")]
    [InlineData(SocialPlatform.YouTube, "https://youtu.be/abc123")]
    [InlineData(SocialPlatform.X, "https://x.com/halagroup")]
    [InlineData(SocialPlatform.TikTok, "https://www.tiktok.com/@halagroup")]
    [InlineData(SocialPlatform.Snapchat, "https://www.snapchat.com/add/halagroup")]
    [InlineData(SocialPlatform.Telegram, "https://t.me/halagroup")]
    [InlineData(SocialPlatform.Pinterest, "https://www.pinterest.com/halagroup")]
    public async Task SocialUrl_ValidHttpsAndAllowedHost_ShouldPass(SocialPlatform platform, string validUrl)
    {
        var req = CreateBaseRequest();
        req.SocialLinks.Add(new AdminSocialLinkDto
        {
            Platform = platform,
            Url = validUrl,
            DisplayOrder = 0,
            IsActive = true
        });

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task SocialLinks_DuplicatePlatform_ShouldFail()
    {
        var req = CreateBaseRequest();
        req.SocialLinks.Add(new AdminSocialLinkDto
        {
            Platform = SocialPlatform.Instagram,
            Url = "https://instagram.com/one",
            DisplayOrder = 0
        });
        req.SocialLinks.Add(new AdminSocialLinkDto
        {
            Platform = SocialPlatform.Instagram,
            Url = "https://instagram.com/two",
            DisplayOrder = 1
        });

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "SocialLinks");
    }

    [Fact]
    public async Task SocialLinks_MoreThan10_ShouldFail()
    {
        var req = CreateBaseRequest();
        for (int i = 0; i < 11; i++)
        {
            req.SocialLinks.Add(new AdminSocialLinkDto
            {
                Platform = SocialPlatform.Instagram,
                Url = $"https://instagram.com/item{i}",
                DisplayOrder = i
            });
        }

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
    }

    [Theory]
    [InlineData("+90 (555) 123-45 67", "+905551234567", "905551234567")]
    [InlineData("0090 555 123 45 67", "+905551234567", "905551234567")]
    [InlineData("+1-202-555-0199", "+12025550199", "12025550199")]
    public void PhoneHelper_Normalization_ShouldFormatE164AndDigitsOnly(
        string input,
        string expectedE164,
        string expectedDigits)
    {
        PhoneHelper.IsValidInternationalPhone(input).Should().BeTrue();
        PhoneHelper.NormalizeToE164(input).Should().Be(expectedE164);
        PhoneHelper.NormalizeToDigitsOnly(input).Should().Be(expectedDigits);
    }

    [Fact]
    public async Task InvalidPhoneAndWhatsApp_ShouldFailValidation()
    {
        var req = CreateBaseRequest();
        req.Phone = "12345";
        req.WhatsAppNumber = "not-a-phone";
        req.Email = "invalid-email";

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Phone");
        result.Errors.Should().Contain(e => e.PropertyName == "WhatsAppNumber");
        result.Errors.Should().Contain(e => e.PropertyName == "Email");
    }

    [Fact]
    public async Task HomeSeo_ArabicRequired_EmptyTitleOrDescription_ShouldFail()
    {
        var req = CreateBaseRequest();
        req.Translations[0].HomeSeoTitle = "";
        req.Translations[0].HomeSeoDescription = "";

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName.Contains("HomeSeoTitle"));
        result.Errors.Should().Contain(e => e.PropertyName.Contains("HomeSeoDescription"));
    }

    [Fact]
    public async Task HomeSeo_ExceedingLengthLimits_ShouldFail()
    {
        var req = CreateBaseRequest();
        req.Translations[0].HomeSeoTitle = new string('A', 71);
        req.Translations[0].HomeSeoDescription = new string('B', 171);

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName.Contains("HomeSeoTitle"));
        result.Errors.Should().Contain(e => e.PropertyName.Contains("HomeSeoDescription"));
    }

    [Theory]
    [InlineData("<b>Title</b>", "Desc")]
    [InlineData("Line1\nLine2", "Desc")]
    [InlineData("[TODO: fill]", "Desc")]
    [InlineData("Valid Title", "<script>alert(1)</script>")]
    [InlineData("Valid Title", "[TODO description]")]
    public async Task HomeSeo_HtmlNewlinesOrTodo_ShouldFail(string title, string desc)
    {
        var req = CreateBaseRequest();
        req.Translations[0].HomeSeoTitle = title;
        req.Translations[0].HomeSeoDescription = desc;

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().BeFalse();
    }

    [Theory]
    [InlineData("http://halaexpo.com.tr/og.jpg", false)]
    [InlineData("javascript:alert(1)", false)]
    [InlineData("/uploads/site-settings/seo/og.jpg", true)]
    [InlineData("https://halagroup.com.tr/uploads/og.png", true)]
    public async Task HomeSeo_OgImageUrlRules_ShouldValidateCorrectly(string url, bool expectedValid)
    {
        var req = CreateBaseRequest();
        req.Translations[0].HomeSeoTitle = "هلا جروب | تنظيم المعارض";
        req.Translations[0].HomeSeoDescription = "تصفح المعارض والمؤتمرات القادمة مع هلا جروب في تركيا والمنطقة العربية.";
        req.Translations[0].HomeOgImageUrl = url;

        var result = await _validator.ValidateAsync(req);

        result.IsValid.Should().Be(expectedValid);
    }
}
