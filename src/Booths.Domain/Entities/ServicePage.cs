using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public enum ServicePageCtaMode
{
    WhatsApp = 0,
    Contact = 1,
    Custom = 2
}

public class ServicePage : AuditableEntity
{
    public string Slug { get; set; } = null!;
    public string IconKey { get; set; } = "briefcase";
    public int SortOrder { get; set; }
    public bool ShowOnHome { get; set; }
    public int HomeSortOrder { get; set; }
    public bool ShowInNavigation { get; set; } = true;
    public bool IsPublished { get; set; }
    public string? CoverImageUrl { get; set; }
    public string? CoverImageThumbUrl { get; set; }
    public int? CoverImageWidth { get; set; }
    public int? CoverImageHeight { get; set; }
    public ServicePageCtaMode CtaMode { get; set; } = ServicePageCtaMode.WhatsApp;
    public string? CtaCustomUrl { get; set; }
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<ServicePageTranslation> Translations { get; set; } = new List<ServicePageTranslation>();
    public ICollection<ServicePageBenefit> Benefits { get; set; } = new List<ServicePageBenefit>();
    public ICollection<ServicePageExhibition> Exhibitions { get; set; } = new List<ServicePageExhibition>();
}

public class ServicePageTranslation : BaseEntity<Guid>
{
    public ServicePageTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid ServicePageId { get; set; }
    public ServicePage ServicePage { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? Intro { get; set; }
    public string? CoverImageAlt { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public string? ExhibitionsSectionTitle { get; set; }
    public string? EmptyTitle { get; set; }
    public string? EmptyText { get; set; }
    public string? CtaTitle { get; set; }
    public string? CtaText { get; set; }
    public string? CtaButtonLabel { get; set; }
}

public class ServicePageBenefit : BaseEntity<Guid>
{
    public ServicePageBenefit()
    {
        Id = Guid.NewGuid();
    }

    public Guid ServicePageId { get; set; }
    public ServicePage ServicePage { get; set; } = null!;

    public string IconKey { get; set; } = "handshake";
    public int SortOrder { get; set; }

    public ICollection<ServicePageBenefitTranslation> Translations { get; set; } = new List<ServicePageBenefitTranslation>();
}

public class ServicePageBenefitTranslation : BaseEntity<Guid>
{
    public ServicePageBenefitTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid ServicePageBenefitId { get; set; }
    public ServicePageBenefit ServicePageBenefit { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class ServicePageExhibition : BaseEntity<Guid>
{
    public ServicePageExhibition()
    {
        Id = Guid.NewGuid();
    }

    public Guid ServicePageId { get; set; }
    public ServicePage ServicePage { get; set; } = null!;

    public Guid ExhibitionId { get; set; }
    public Exhibition Exhibition { get; set; } = null!;

    public int SortOrder { get; set; }
}
