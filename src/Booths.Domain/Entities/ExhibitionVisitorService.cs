namespace Booths.Domain.Entities;

public class ExhibitionVisitorService
{
    public Guid ExhibitionId { get; set; }
    public Exhibition Exhibition { get; set; } = null!;

    public Guid VisitorServiceId { get; set; }
    public VisitorService VisitorService { get; set; } = null!;
}
