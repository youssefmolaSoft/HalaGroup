using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class SectorConfiguration : IEntityTypeConfiguration<Sector>
{
    public void Configure(EntityTypeBuilder<Sector> builder)
    {
        builder.ToTable("Sectors");

        builder.HasKey(s => s.Id);

        builder.Property(s => s.IconUrl)
            .HasMaxLength(500);
    }
}

public class SectorTranslationConfiguration : IEntityTypeConfiguration<SectorTranslation>
{
    public void Configure(EntityTypeBuilder<SectorTranslation> builder)
    {
        builder.ToTable("SectorTranslations");

        builder.HasKey(st => st.Id);

        builder.Property(st => st.Locale)
            .IsRequired()
            .HasMaxLength(10);

        builder.Property(st => st.Name)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(st => st.Slug)
            .IsRequired()
            .HasMaxLength(250);

        builder.HasOne(st => st.Sector)
            .WithMany(s => s.Translations)
            .HasForeignKey(st => st.SectorId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(st => new { st.SectorId, st.Locale })
            .IsUnique();

        builder.HasIndex(st => new { st.Locale, st.Slug })
            .IsUnique();
    }
}

public class ExhibitionSectorConfiguration : IEntityTypeConfiguration<ExhibitionSector>
{
    public void Configure(EntityTypeBuilder<ExhibitionSector> builder)
    {
        builder.ToTable("ExhibitionSectors");

        builder.HasKey(es => new { es.ExhibitionId, es.SectorId });

        builder.HasOne(es => es.Exhibition)
            .WithMany(e => e.ExhibitionSectors)
            .HasForeignKey(es => es.ExhibitionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(es => es.Sector)
            .WithMany(s => s.ExhibitionSectors)
            .HasForeignKey(es => es.SectorId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
