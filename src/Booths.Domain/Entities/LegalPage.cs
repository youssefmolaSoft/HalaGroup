using Booths.Domain.Common;
using Booths.Domain.Enums;

namespace Booths.Domain.Entities;

public class LegalPage : AuditableEntity
{
    public LegalPageKind Kind { get; set; } = LegalPageKind.Custom;
    public string Slug { get; set; } = null!;
    public bool IsPublished { get; set; }
    public bool HasBeenPublished { get; set; }
    public DateTime? PublishedAtUtc { get; set; }
    public DateOnly? EffectiveDate { get; set; }
    public bool ShowInFooter { get; set; } = true;
    public int FooterOrder { get; set; }
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<LegalPageTranslation> Translations { get; set; } = new List<LegalPageTranslation>();
    public ICollection<LegalPageRevision> Revisions { get; set; } = new List<LegalPageRevision>();

    public bool IsSystemKind => Kind != LegalPageKind.Custom;
}

public class LegalPageTranslation : BaseEntity<Guid>
{
    public LegalPageTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid LegalPageId { get; set; }
    public LegalPage LegalPage { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? ContentHtml { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

public class LegalPageRevision : BaseEntity<Guid>
{
    public LegalPageRevision()
    {
        Id = Guid.NewGuid();
    }

    public Guid LegalPageId { get; set; }
    public LegalPage LegalPage { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string ContentHtml { get; set; } = string.Empty;
    public string TitleSnapshot { get; set; } = string.Empty;
    public string? ChangedBy { get; set; }
    public DateTime ChangedAtUtc { get; set; }
    public string ContentHash { get; set; } = string.Empty;
    public LegalPageRevisionReason Reason { get; set; } = LegalPageRevisionReason.Saved;
}
