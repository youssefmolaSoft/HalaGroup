using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public enum HomeSectionKey
{
    Services = 1,
    Testimonials = 2,
    Gallery = 3,
    Stats = 4
}

public class HomeSectionSetting : AuditableEntity
{
    public HomeSectionKey SectionKey { get; set; }
    public bool IsVisible { get; set; } = true;
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<HomeSectionTranslation> Translations { get; set; } = new List<HomeSectionTranslation>();
}

public class HomeSectionTranslation : BaseEntity<Guid>
{
    public HomeSectionTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid HomeSectionSettingId { get; set; }
    public HomeSectionSetting HomeSectionSetting { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
}
