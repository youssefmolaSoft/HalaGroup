using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class Sector : AuditableEntity
{
    public string? IconUrl { get; set; }

    public ICollection<SectorTranslation> Translations { get; set; } = new List<SectorTranslation>();
    public ICollection<ExhibitionSector> ExhibitionSectors { get; set; } = new List<ExhibitionSector>();
}
