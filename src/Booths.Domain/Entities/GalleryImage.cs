using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class GalleryImage : AuditableEntity
{
    public string ImageUrl { get; set; } = string.Empty;
    public string? ThumbUrl { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<GalleryImageTranslation> Translations { get; set; } = new List<GalleryImageTranslation>();
}

public class GalleryImageTranslation : BaseEntity<Guid>
{
    public GalleryImageTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid GalleryImageId { get; set; }
    public GalleryImage GalleryImage { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string AltText { get; set; } = string.Empty;
    public string? Caption { get; set; }
}
