using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class VisitorServiceTranslation : BaseEntity
{
    public Guid VisitorServiceId { get; set; }
    public VisitorService VisitorService { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
}
