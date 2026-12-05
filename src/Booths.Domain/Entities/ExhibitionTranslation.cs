using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class ExhibitionTranslation : BaseEntity
{
    public Guid ExhibitionId { get; set; }
    public Exhibition Exhibition { get; set; } = null!;

    public string Locale { get; set; } = null!; // ar, en, tr
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}
