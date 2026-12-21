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

public class HeroExhibitionOptionDto
{
    public Guid Id { get; set; }
    public string NameAr { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public int TemporalStatus { get; set; }
}

public class AdminHeroDto
{
    public Guid Id { get; set; }
    public Guid? HeroExhibitionId { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<HeroTranslationDto> Translations { get; set; } = new();
    public List<HeroExhibitionOptionDto> AvailableExhibitions { get; set; } = new();
}

public class UpdateHeroRequest
{
    public Guid? HeroExhibitionId { get; set; }
    public List<HeroTranslationDto> Translations { get; set; } = new();
}
