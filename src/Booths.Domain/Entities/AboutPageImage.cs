using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class AboutPageImage : BaseEntity<Guid>
{
    public AboutPageImage()
    {
        Id = Guid.NewGuid();
    }

    public Guid AboutPageId { get; set; }
    public AboutPage AboutPage { get; set; } = null!;

    public string ImageUrl { get; set; } = null!;
    public string ThumbUrl { get; set; } = null!;
    public int Width { get; set; }
    public int Height { get; set; }
    public int DisplayOrder { get; set; }

    public ICollection<AboutPageImageTranslation> Translations { get; set; } = new List<AboutPageImageTranslation>();
}

public class AboutPageImageTranslation : BaseEntity<Guid>
{
    public AboutPageImageTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid AboutPageImageId { get; set; }
    public AboutPageImage AboutPageImage { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string? Caption { get; set; }
    public string? AltText { get; set; }
}
