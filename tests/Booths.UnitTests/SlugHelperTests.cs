using Booths.Application.Common.Helpers;
using Xunit;

namespace Booths.UnitTests;

public class SlugHelperTests
{
    [Theory]
    [InlineData("معرض إسطنبول الدولي للتقنية 2027", "معرض-اسطنبول-الدولي-للتقنيه-2027")]
    [InlineData("مَعْرِضُ الأَغْذِيَةِ وَالزِّرَاعَةِ", "معرض-الاغذيه-والزراعه")]
    [InlineData("مؤتمر الرعاية الصحية في الشرق الأوسط", "مؤتمر-الرعايه-الصحيه-في-الشرق-الاوسط")]
    public void GenerateSlug_ShouldNormalizeArabicTitlesCorrectly(string input, string expected)
    {
        var result = SlugHelper.GenerateSlug(input);
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData("Istanbul International Tech Expo 2027", "istanbul-international-tech-expo-2027")]
    [InlineData("Special & Healthcare Innovations: B2B Matchmaking!", "special-healthcare-innovations-b2b-matchmaking")]
    public void GenerateSlug_ShouldFormatEnglishTitlesCorrectly(string input, string expected)
    {
        var result = SlugHelper.GenerateSlug(input);
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData("İstanbul Uluslararası Çağdaş Sanat Fuarı 2027", "istanbul-uluslararasi-cagdas-sanat-fuari-2027")]
    [InlineData("Gıda ve İçecek Ürünleri Sergisi", "gida-ve-icecek-urunleri-sergisi")]
    public void GenerateSlug_ShouldTransliterateTurkishCharactersCorrectly(string input, string expected)
    {
        var result = SlugHelper.GenerateSlug(input);
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(null, "")]
    [InlineData("", "")]
    [InlineData("   ", "")]
    public void GenerateSlug_ShouldHandleEmptyInputs(string? input, string expected)
    {
        var result = SlugHelper.GenerateSlug(input);
        Assert.Equal(expected, result);
    }
}
