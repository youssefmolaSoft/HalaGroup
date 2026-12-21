using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class SiteHeroSetting : AuditableEntity
{
    public Guid? HeroExhibitionId { get; set; }
    public Exhibition? HeroExhibition { get; set; }

    public ICollection<SiteHeroTranslation> Translations { get; set; } = new List<SiteHeroTranslation>();
}
