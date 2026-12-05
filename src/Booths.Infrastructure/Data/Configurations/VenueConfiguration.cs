using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class VenueConfiguration : IEntityTypeConfiguration<Venue>
{
    public void Configure(EntityTypeBuilder<Venue> builder)
    {
        builder.ToTable("Venues");

        builder.HasKey(v => v.Id);

        builder.Property(v => v.WebsiteUrl)
            .HasMaxLength(500);

        builder.Property(v => v.Latitude)
            .HasMaxLength(50);

        builder.Property(v => v.Longitude)
            .HasMaxLength(50);
    }
}

public class VenueTranslationConfiguration : IEntityTypeConfiguration<VenueTranslation>
{
    public void Configure(EntityTypeBuilder<VenueTranslation> builder)
    {
        builder.ToTable("VenueTranslations");

        builder.HasKey(vt => vt.Id);

        builder.Property(vt => vt.Locale)
            .IsRequired()
            .HasMaxLength(10);

        builder.Property(vt => vt.Name)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(vt => vt.Address)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(vt => vt.City)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(vt => vt.Country)
            .IsRequired()
            .HasMaxLength(100);

        builder.HasOne(vt => vt.Venue)
            .WithMany(v => v.Translations)
            .HasForeignKey(vt => vt.VenueId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(vt => new { vt.VenueId, vt.Locale })
            .IsUnique();

        builder.HasIndex(vt => vt.City);
    }
}
