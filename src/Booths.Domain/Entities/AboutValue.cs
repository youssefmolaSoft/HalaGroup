using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class AboutValue : BaseEntity<Guid>
{
    public AboutValue()
    {
        Id = Guid.NewGuid();
    }

    public Guid AboutPageId { get; set; }
    public AboutPage AboutPage { get; set; } = null!;

    public string IconKey { get; set; } = "award";
    public int DisplayOrder { get; set; }

    public ICollection<AboutValueTranslation> Translations { get; set; } = new List<AboutValueTranslation>();
}

public class AboutValueTranslation : BaseEntity<Guid>
{
    public AboutValueTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid AboutValueId { get; set; }
    public AboutValue AboutValue { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}
