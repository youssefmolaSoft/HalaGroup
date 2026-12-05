namespace Booths.Application.SiteContent.Dtos;

public class PublicHeroDto
{
    public string Badge { get; set; } = string.Empty;
    public string TitlePart1 { get; set; } = string.Empty;
    public string TitleHighlight { get; set; } = string.Empty;
    public string TitlePart2 { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ResolvedLocale { get; set; } = "ar";
}

public class HeroTranslationDto
{
    public string Locale { get; set; } = null!;
    public string Badge { get; set; } = string.Empty;
    public string TitlePart1 { get; set; } = string.Empty;
    public string TitleHighlight { get; set; } = string.Empty;
    public string TitlePart2 { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

public class AdminHeroDto
{
    public Guid Id { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<HeroTranslationDto> Translations { get; set; } = new();
}

public class UpdateHeroRequest
{
    public List<HeroTranslationDto> Translations { get; set; } = new();
}
