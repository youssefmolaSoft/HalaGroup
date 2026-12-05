using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class VisitorServiceConfiguration : IEntityTypeConfiguration<VisitorService>
{
    public void Configure(EntityTypeBuilder<VisitorService> builder)
    {
        builder.ToTable("VisitorServices");

        builder.HasKey(v => v.Id);

        builder.Property(v => v.Slug)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(v => v.IconUrl)
            .HasMaxLength(500);

        builder.Property(v => v.IsActive)
            .HasDefaultValue(false);

        builder.HasIndex(v => v.Slug)
            .IsUnique();

        builder.HasIndex(v => new { v.IsActive, v.DisplayOrder });
    }
}

public class VisitorServiceTranslationConfiguration : IEntityTypeConfiguration<VisitorServiceTranslation>
{
    public void Configure(EntityTypeBuilder<VisitorServiceTranslation> builder)
    {
        builder.ToTable("VisitorServiceTranslations");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.Locale)
            .IsRequired()
            .HasMaxLength(10);

        builder.Property(t => t.Name)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(t => t.Description)
            .HasMaxLength(500);

        builder.HasOne(t => t.VisitorService)
            .WithMany(v => v.Translations)
            .HasForeignKey(t => t.VisitorServiceId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.VisitorServiceId, t.Locale })
            .IsUnique();
    }
}

public class ExhibitionVisitorServiceConfiguration : IEntityTypeConfiguration<ExhibitionVisitorService>
{
    public void Configure(EntityTypeBuilder<ExhibitionVisitorService> builder)
    {
        builder.ToTable("ExhibitionVisitorServices");

        builder.HasKey(ev => new { ev.ExhibitionId, ev.VisitorServiceId });

        builder.HasOne(ev => ev.Exhibition)
            .WithMany(e => e.ExhibitionVisitorServices)
            .HasForeignKey(ev => ev.ExhibitionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(ev => ev.VisitorService)
            .WithMany(v => v.ExhibitionVisitorServices)
            .HasForeignKey(ev => ev.VisitorServiceId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
