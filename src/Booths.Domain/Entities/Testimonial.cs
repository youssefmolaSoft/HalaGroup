using Booths.Domain.Common;

namespace Booths.Domain.Entities;

public class Testimonial : AuditableEntity
{
    public string AuthorName { get; set; } = string.Empty;
    public int? Rating { get; set; }
    public string? AvatarUrl { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsFeatured { get; set; }
    public int SortOrder { get; set; }
    public string RowVersion { get; set; } = Guid.NewGuid().ToString("N");

    public ICollection<TestimonialTranslation> Translations { get; set; } = new List<TestimonialTranslation>();
}

public class TestimonialTranslation : BaseEntity<Guid>
{
    public TestimonialTranslation()
    {
        Id = Guid.NewGuid();
    }

    public Guid TestimonialId { get; set; }
    public Testimonial Testimonial { get; set; } = null!;

    public string Locale { get; set; } = null!;
    public string? AuthorRole { get; set; }
    public string Quote { get; set; } = string.Empty;
}
