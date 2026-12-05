using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class VenueTranslation : BaseEntity
{
    public Guid VenueId { get; set; }
    public Venue Venue { get; set; } = null!;

    public string Locale { get; set; } = null!; // ar, en, tr
    public string Name { get; set; } = null!;
    public string Address { get; set; } = null!;
    public string City { get; set; } = null!;
    public string Country { get; set; } = null!;
}
