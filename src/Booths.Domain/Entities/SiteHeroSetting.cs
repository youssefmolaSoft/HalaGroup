using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class SiteHeroSetting : AuditableEntity
{
    public ICollection<SiteHeroTranslation> Translations { get; set; } = new List<SiteHeroTranslation>();
}
