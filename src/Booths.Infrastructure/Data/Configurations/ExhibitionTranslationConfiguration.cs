using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class ExhibitionTranslationConfiguration : IEntityTypeConfiguration<ExhibitionTranslation>
{
    public void Configure(EntityTypeBuilder<ExhibitionTranslation> builder)
    {
        builder.ToTable("ExhibitionTranslations");

        builder.HasKey(et => et.Id);

        builder.Property(et => et.Locale)
            .IsRequired()
            .HasMaxLength(10);

        builder.Property(et => et.Name)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(et => et.Slug)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(et => et.ShortDescription)
            .HasMaxLength(160);

        builder.Property(et => et.SeoTitle)
            .HasMaxLength(100);

        builder.Property(et => et.SeoDescription)
            .HasMaxLength(200);

        builder.HasOne(et => et.Exhibition)
            .WithMany(e => e.Translations)
            .HasForeignKey(et => et.ExhibitionId)
            .OnDelete(DeleteBehavior.Cascade);

        // Specified Unique Indexes
        builder.HasIndex(et => new { et.ExhibitionId, et.Locale })
            .IsUnique();

        builder.HasIndex(et => new { et.Locale, et.Slug })
            .IsUnique();

        builder.HasIndex(et => et.Slug);
    }
}
