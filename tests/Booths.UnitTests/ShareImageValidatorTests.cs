using System.Globalization;
using Booths.Application.SiteSettings.Helpers;
using FluentAssertions;

namespace Booths.UnitTests;

public class ShareImageValidatorTests
{
    [Fact]
    public void Validate_Valid1200x630JpegUnder300Kb_ShouldPassWithNoWarning()
    {
        var result = ShareImageValidationHelper.Validate(1200, 630, 180 * 1024, "image/jpeg");

        result.IsValid.Should().BeTrue();
        result.HasSizeWarning.Should().BeFalse();
        result.ErrorMessage.Should().BeNull();
    }

    [Fact]
    public void Validate_ValidPngBetween300KbAnd1Mb_ShouldPassWithSoftWarning()
    {
        var result = ShareImageValidationHelper.Validate(1920, 1005, 450 * 1024, "image/png");

        result.IsValid.Should().BeTrue();
        result.HasSizeWarning.Should().BeTrue();
        result.WarningMessage.Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public void Validate_WebPFormat_ShouldFailWithLocalizedMessage()
    {
        var prev = CultureInfo.CurrentUICulture;
        try
        {
            CultureInfo.CurrentUICulture = new CultureInfo("en");
            var result = ShareImageValidationHelper.Validate(1200, 630, 150 * 1024, "image/webp");
            result.IsValid.Should().BeFalse();
            result.ErrorMessage.Should().Contain("JPEG or PNG");
        }
        finally
        {
            CultureInfo.CurrentUICulture = prev;
        }
    }

    [Fact]
    public void Validate_FileOver1Mb_ShouldFail()
    {
        var result = ShareImageValidationHelper.Validate(1200, 630, 1024 * 1024 + 1, "image/jpeg");

        result.IsValid.Should().BeFalse();
        result.ErrorMessage.Should().Contain("1");
    }

    [Theory]
    [InlineData(1199, 630)]
    [InlineData(1200, 629)]
    public void Validate_BelowMinimumDimensions_ShouldFail(int width, int height)
    {
        var result = ShareImageValidationHelper.Validate(width, height, 150 * 1024, "image/jpeg");

        result.IsValid.Should().BeFalse();
        result.ErrorMessage.Should().Contain("1200");
    }

    [Theory]
    [InlineData(2401, 1260)]
    [InlineData(2400, 1261)]
    public void Validate_AboveMaximumDimensions_ShouldFail(int width, int height)
    {
        var result = ShareImageValidationHelper.Validate(width, height, 150 * 1024, "image/jpeg");

        result.IsValid.Should().BeFalse();
        result.ErrorMessage.Should().Contain("2400");
    }

    [Theory]
    [InlineData(1200, 1200)] // 1.00:1 square
    [InlineData(1200, 800)]  // 1.50:1
    public void Validate_InvalidAspectRatio_ShouldFail(int width, int height)
    {
        var result = ShareImageValidationHelper.Validate(width, height, 150 * 1024, "image/jpeg");

        result.IsValid.Should().BeFalse();
        result.ErrorMessage.Should().Contain("1.91");
    }

    [Theory]
    [InlineData("ar", "1.91")]
    [InlineData("en", "1.91")]
    [InlineData("tr", "1.91")]
    public void Validate_LocalizedMessages_WorkAcrossAllThreeLocales(string locale, string expectedToken)
    {
        var prev = CultureInfo.CurrentUICulture;
        try
        {
            CultureInfo.CurrentUICulture = new CultureInfo(locale);
            var result = ShareImageValidationHelper.Validate(1200, 1200, 150 * 1024, "image/jpeg");
            result.IsValid.Should().BeFalse();
            result.ErrorMessage.Should().Contain(expectedToken);
        }
        finally
        {
            CultureInfo.CurrentUICulture = prev;
        }
    }
}
