using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class AboutPage : AuditableEntity
{
    public string? HeroImageUrl { get; set; }
    public string? HeroThumbUrl { get; set; }
    public string? StoryImageUrl { get; set; }
    public string? StoryThumbUrl { get; set; }
    public bool IsPublished { get; set; } = false;
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<AboutPageTranslation> Translations { get; set; } = new List<AboutPageTranslation>();
    public ICollection<AboutValue> Values { get; set; } = new List<AboutValue>();
    public ICollection<AboutPageImage> Images { get; set; } = new List<AboutPageImage>();
}
