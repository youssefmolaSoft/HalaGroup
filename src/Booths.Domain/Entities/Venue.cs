using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class Venue : AuditableEntity
{
    public string? WebsiteUrl { get; set; }
    public string? Latitude { get; set; }
    public string? Longitude { get; set; }

    public ICollection<VenueTranslation> Translations { get; set; } = new List<VenueTranslation>();
    public ICollection<Exhibition> Exhibitions { get; set; } = new List<Exhibition>();
}
