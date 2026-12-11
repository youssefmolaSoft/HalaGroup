using Booths.Application.VisitorServices.Dtos;
using Booths.Domain.Enums;

namespace Booths.Application.Exhibitions.Dtos.Public;

public class ExhibitionDetailDto
{
    public Guid Id { get; set; }
    public ExhibitionType Type { get; set; } = ExhibitionType.Exhibition;
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public string ResolvedLocale { get; set; } = null!;

    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string TimeZoneId { get; set; } = null!;
    public string? OpeningHours { get; set; }
    public TemporalStatus TemporalStatus { get; set; }

    public int EditionYear { get; set; }
    public int? EditionNumber { get; set; }
    public bool IsFeatured { get; set; }

    public string? CoverImageUrl { get; set; }
    public List<string> Gallery { get; set; } = new();
    public string? BrochureUrl { get; set; }
    public string? OfficialWebsiteUrl { get; set; }
    public string? OrganizerName { get; set; }
    public string? RegistrationWhatsAppNumber { get; set; }

    public DateTime UpdatedAt { get; set; }
    public List<ExhibitionAlternateSlugDto> Alternates { get; set; } = new();

    public VenueBriefDto Venue { get; set; } = null!;
    public List<SectorBriefDto> Sectors { get; set; } = new();
    public List<VisitorServiceBriefDto> VisitorServices { get; set; } = new();
}

public class VenueBriefDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string Address { get; set; } = null!;
    public string City { get; set; } = null!;
    public string Country { get; set; } = null!;
    public string? CountryCode { get; set; }
    public string? WebsiteUrl { get; set; }
    public string? Latitude { get; set; }
    public string? Longitude { get; set; }
}

public class ExhibitionAlternateSlugDto
{
    public string Locale { get; set; } = null!;
    public string Slug { get; set; } = null!;
}

public class ExhibitionSitemapItemDto
{
    public ExhibitionType Type { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<ExhibitionAlternateSlugDto> Alternates { get; set; } = new();
}
