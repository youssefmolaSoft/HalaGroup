using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class HomeContactCta : AuditableEntity
{
    public bool IsVisible { get; set; } = true;
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<HomeContactCtaTranslation> Translations { get; set; } = new List<HomeContactCtaTranslation>();
    public ICollection<HomeContactCtaBenefit> Benefits { get; set; } = new List<HomeContactCtaBenefit>();
}

public class HomeContactCtaTranslation : BaseEntity<Guid>
{
    public HomeContactCtaTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid HomeContactCtaId { get; set; }
    public HomeContactCta HomeContactCta { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Intro { get; set; }
}

public class HomeContactCtaBenefit : BaseEntity<Guid>
{
    public HomeContactCtaBenefit()
    {
        Id = Guid.NewGuid();
    }

    public Guid HomeContactCtaId { get; set; }
    public HomeContactCta HomeContactCta { get; set; } = null!;

    public string IconKey { get; set; } = "trending-up";
    public int SortOrder { get; set; }

    public ICollection<HomeContactCtaBenefitTranslation> Translations { get; set; } = new List<HomeContactCtaBenefitTranslation>();
}

public class HomeContactCtaBenefitTranslation : BaseEntity<Guid>
{
    public HomeContactCtaBenefitTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid HomeContactCtaBenefitId { get; set; }
    public HomeContactCtaBenefit HomeContactCtaBenefit { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}
