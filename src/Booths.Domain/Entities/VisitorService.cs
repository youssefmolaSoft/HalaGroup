using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class VisitorService : AuditableEntity
{
    public string Slug { get; set; } = null!;
    public string? IconUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = false;

    public ICollection<VisitorServiceTranslation> Translations { get; set; } = new List<VisitorServiceTranslation>();
    public ICollection<ExhibitionVisitorService> ExhibitionVisitorServices { get; set; } = new List<ExhibitionVisitorService>();
}
