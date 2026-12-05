using Booths.Domain.Enums;

namespace Booths.Application.Exhibitions.Dtos.Public;

public class ExhibitionListDto
{
    public Guid Id { get; set; }
    public ExhibitionType Type { get; set; } = ExhibitionType.Exhibition;
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? ShortDescription { get; set; }
    public string ResolvedLocale { get; set; } = null!;

    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string TimeZoneId { get; set; } = null!;
    public TemporalStatus TemporalStatus { get; set; }

    public int EditionYear { get; set; }
    public int? EditionNumber { get; set; }
    public bool IsFeatured { get; set; }

    public string? CoverImageUrl { get; set; }
    public string? OrganizerName { get; set; }

    // Venue summary
    public Guid VenueId { get; set; }
    public string VenueName { get; set; } = null!;
    public string City { get; set; } = null!;
    public string Country { get; set; } = null!;

    // Sectors
    public List<SectorBriefDto> Sectors { get; set; } = new();
}

public class SectorBriefDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? IconUrl { get; set; }
}
