using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class HomeStatItem : AuditableEntity
{
    public int Value { get; set; }
    public string? Suffix { get; set; } = "+";
    public int SortOrder { get; set; }
    public bool IsVisible { get; set; } = true;

    public ICollection<HomeStatItemTranslation> Translations { get; set; } = new List<HomeStatItemTranslation>();
}

public class HomeStatItemTranslation : BaseEntity<Guid>
{
    public HomeStatItemTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid HomeStatItemId { get; set; }
    public HomeStatItem HomeStatItem { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Label { get; set; } = string.Empty;
}
