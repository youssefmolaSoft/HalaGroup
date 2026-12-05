namespace Booths.Domain.Entities;

public class ExhibitionSector
{
    public Guid ExhibitionId { get; set; }
    public Exhibition Exhibition { get; set; } = null!;

    public Guid SectorId { get; set; }
    public Sector Sector { get; set; } = null!;
}
