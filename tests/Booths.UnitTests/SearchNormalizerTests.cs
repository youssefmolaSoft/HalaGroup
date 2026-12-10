using System.Text.Json;
using Booths.Application.Common.Helpers;

namespace Booths.UnitTests;

public class SearchNormalizerTests
{
    private static readonly Vectors Shared = JsonSerializer.Deserialize<Vectors>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "search-vectors.json")),
        new JsonSerializerOptions(JsonSerializerDefaults.Web))!;

    public static IEnumerable<object[]> NormalizationVectors =>
        Shared.Normalization.Select(vector => new object[] { vector.Values, vector.Expected });

    public static IEnumerable<object[]> MatchingVectors =>
        Shared.Matching.Select(vector => new object[] { vector.Query, vector.Text, vector.Expected });

    [Theory]
    [MemberData(nameof(NormalizationVectors))]
    public void NormalizesSharedVectors(string[] values, string expected)
    {
        foreach (var value in values) Assert.Equal(expected, SearchNormalizer.Normalize(value));
    }

    [Theory]
    [MemberData(nameof(MatchingVectors))]
    public void MatchesSharedVectors(string query, string text, bool expected)
    {
        var tokens = SearchNormalizer.Tokenize(query);
        var normalized = SearchNormalizer.Normalize(text);
        Assert.Equal(expected, tokens.Length > 0 && tokens.All(token => normalized.Contains(token, StringComparison.Ordinal)));
    }

    [Theory]
    [InlineData("100%", @"%100\%%")]
    [InlineData("a_b", @"%a\_b%")]
    [InlineData("[abc]", @"%\[abc]%")]
    [InlineData(@"\", @"%\\%")]
    public void LikePatternEscapesLiteralMetacharacters(string token, string expected)
    {
        Assert.Equal(expected, SearchLikePattern.Contains(token));
        Assert.Equal(@"\", SearchLikePattern.Escape);
    }

    private sealed record Vectors(NormalizationVector[] Normalization, MatchingVector[] Matching);
    private sealed record NormalizationVector(string[] Values, string Expected);
    private sealed record MatchingVector(string Query, string Text, bool Expected);
}
