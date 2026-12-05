using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class AboutPageTranslation : BaseEntity<Guid>
{
    public AboutPageTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid AboutPageId { get; set; }
    public AboutPage AboutPage { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public string? Story { get; set; }
    public string? Vision { get; set; }
    public string? Mission { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}
