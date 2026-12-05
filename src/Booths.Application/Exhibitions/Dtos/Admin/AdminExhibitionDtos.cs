using Booths.Domain.Enums;

namespace Booths.Application.Exhibitions.Dtos.Admin;

public class AdminExhibitionListDto
{
    public Guid Id { get; set; }
    public ExhibitionType Type { get; set; } = ExhibitionType.Exhibition;
    public string DefaultName { get; set; } = null!;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string TimeZoneId { get; set; } = null!;
    public ExhibitionStatus Status { get; set; }
    public bool IsFeatured { get; set; }
    public int EditionYear { get; set; }
    public string VenueName { get; set; } = null!;
    public string VenueCity { get; set; } = string.Empty;
    public string VenueCountry { get; set; } = string.Empty;
    public List<string> Locales { get; set; } = new();
    public DateTime CreatedAtUtc { get; set; }
}

public class AdminExhibitionDetailDto
{
    public Guid Id { get; set; }
    public ExhibitionType Type { get; set; } = ExhibitionType.Exhibition;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string TimeZoneId { get; set; } = null!;
    public string? OpeningHours { get; set; }
    public int EditionYear { get; set; }
    public int? EditionNumber { get; set; }
    public ExhibitionStatus Status { get; set; }
    public bool IsFeatured { get; set; }

    public Guid VenueId { get; set; }
    public List<Guid> SectorIds { get; set; } = new();
    public List<Guid> VisitorServiceIds { get; set; } = new();

    public string? CoverImageUrl { get; set; }
    public List<string> Gallery { get; set; } = new();
    public string? BrochureUrl { get; set; }
    public string? OfficialWebsiteUrl { get; set; }
    public string? OrganizerName { get; set; }

    public string? ContactPersonName { get; set; }
    public string? ContactPhone { get; set; }
    public string? RegistrationWhatsAppNumber { get; set; }

    public List<AdminExhibitionTranslationDto> Translations { get; set; } = new();

    public DateTime CreatedAtUtc { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
}

public class AdminExhibitionTranslationDto
{
    public string Locale { get; set; } = null!; // ar, en, tr
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

public class CreateExhibitionRequest
{
    public ExhibitionType Type { get; set; } = ExhibitionType.Exhibition;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string TimeZoneId { get; set; } = "Europe/Istanbul";
    public string? OpeningHours { get; set; }
    public int? EditionNumber { get; set; }
    public bool IsFeatured { get; set; }

    public Guid VenueId { get; set; }
    public List<Guid> SectorIds { get; set; } = new();
    public List<Guid> VisitorServiceIds { get; set; } = new();

    public string? CoverImageUrl { get; set; }
    public List<string> Gallery { get; set; } = new();
    public string? BrochureUrl { get; set; }
    public string? OfficialWebsiteUrl { get; set; }
    public string? OrganizerName { get; set; }

    public string? ContactPersonName { get; set; }
    public string? ContactPhone { get; set; }
    public string? RegistrationWhatsAppNumber { get; set; }

    public List<AdminExhibitionTranslationDto> Translations { get; set; } = new();
}

public class UpdateExhibitionRequest : CreateExhibitionRequest
{
    // Nullable on update so omitting `type` preserves the existing event type,
    // while explicitly passing a mismatched type still triggers EventTypeImmutable.
    public new ExhibitionType? Type { get; set; }
}
