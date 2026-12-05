using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class SectorTranslation : BaseEntity
{
    public Guid SectorId { get; set; }
    public Sector Sector { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
}
