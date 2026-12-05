using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class SiteHeroTranslation : BaseEntity
{
    public Guid SiteHeroSettingId { get; set; }
    public SiteHeroSetting SiteHeroSetting { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Badge { get; set; } = null!;
    public string TitlePart1 { get; set; } = null!;
    public string TitleHighlight { get; set; } = null!;
    public string TitlePart2 { get; set; } = null!;
    public string Description { get; set; } = null!;
}
