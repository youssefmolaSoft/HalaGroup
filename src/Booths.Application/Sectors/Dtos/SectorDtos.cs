namespace Booths.Application.Sectors.Dtos;

public record SectorTranslationDto(
    string? Locale,
    string? Name,
    string? Slug
);

public record SectorDto(
    Guid Id,
    string Name,
    string Slug,
    string? IconUrl,
    IReadOnlyList<SectorTranslationDto> Translations,
    int EventCount = 0
);

public record CreateSectorRequest(
    string? IconUrl,
    List<SectorTranslationDto>? Translations
);

public record UpdateSectorRequest(
    string? IconUrl,
    List<SectorTranslationDto>? Translations
);
