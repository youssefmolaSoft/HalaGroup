namespace Booths.Application.Venues.Dtos;

public record VenueTranslationDto(
    string? Locale,
    string? Name,
    string? Address,
    string? City,
    string? Country
);

public record VenueDto(
    Guid Id,
    string Name,
    string Address,
    string City,
    string Country,
    string? WebsiteUrl,
    string? Latitude,
    string? Longitude,
    IReadOnlyList<VenueTranslationDto> Translations
);

public record CreateVenueRequest(
    string? WebsiteUrl,
    string? Latitude,
    string? Longitude,
    List<VenueTranslationDto>? Translations
);

public record UpdateVenueRequest(
    string? WebsiteUrl,
    string? Latitude,
    string? Longitude,
    List<VenueTranslationDto>? Translations
);

public record VenueFilterOptionsDto(
    IReadOnlyList<string> Countries,
    IReadOnlyList<string> Cities
);
