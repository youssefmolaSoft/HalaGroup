using Booths.Domain.Common;
using Booths.Domain.Enums;

namespace Booths.Domain.Entities;

public class SiteSettings : AuditableEntity
{
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? WhatsAppNumber { get; set; }
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<SiteSettingsTranslation> Translations { get; set; } = new List<SiteSettingsTranslation>();
    public ICollection<SocialLink> SocialLinks { get; set; } = new List<SocialLink>();
}

public class SiteSettingsTranslation : BaseEntity<Guid>
{
    public SiteSettingsTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid SiteSettingsId { get; set; }
    public SiteSettings SiteSettings { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string? Address { get; set; }
    public string? WhatsAppNote { get; set; }
    public string? HomeSeoTitle { get; set; }
    public string? HomeSeoDescription { get; set; }
    public string? HomeOgImageUrl { get; set; }
    public int? HomeOgImageWidth { get; set; }
    public int? HomeOgImageHeight { get; set; }
}

public class SocialLink : BaseEntity<Guid>
{
    public SocialLink()
    {
        Id = Guid.NewGuid();
    }

    public Guid SiteSettingsId { get; set; }
    public SiteSettings SiteSettings { get; set; } = null!;

    public SocialPlatform Platform { get; set; }
    public string Url { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}
