using System.Text.Json;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class ExhibitionConfiguration : IEntityTypeConfiguration<Exhibition>
{
    public void Configure(EntityTypeBuilder<Exhibition> builder)
    {
        builder.ToTable("Exhibitions");

        builder.HasKey(e => e.Id);

        builder.Property(e => e.Type)
            .HasConversion<int>()
            .HasDefaultValue(ExhibitionType.Exhibition)
            .IsRequired();

        builder.Property(e => e.TimeZoneId)
            .IsRequired()
            .HasMaxLength(100)
            .HasDefaultValue("Europe/Istanbul");

        builder.Property(e => e.OpeningHours)
            .HasMaxLength(200);

        builder.Property(e => e.OrganizerName)
            .HasMaxLength(200);

        builder.Property(e => e.OfficialWebsiteUrl)
            .HasMaxLength(500);

        builder.Property(e => e.CoverImageUrl)
            .HasMaxLength(500);

        builder.Property(e => e.BrochureUrl)
            .HasMaxLength(500);

        builder.Property(e => e.ContactPersonName)
            .HasMaxLength(150);

        builder.Property(e => e.ContactPhone)
            .HasMaxLength(20);

        builder.Property(e => e.RegistrationWhatsAppNumber)
            .HasMaxLength(20);

        // JSON collection for Gallery
        var jsonOptions = (JsonSerializerOptions?)null;
        builder.Property(e => e.Gallery)
            .HasConversion(
                v => JsonSerializer.Serialize(v, jsonOptions),
                v => string.IsNullOrWhiteSpace(v)
                    ? new List<string>()
                    : JsonSerializer.Deserialize<List<string>>(v, jsonOptions) ?? new List<string>())
            .Metadata.SetValueComparer(new ValueComparer<List<string>>(
                (c1, c2) => (c1 == null && c2 == null) || (c1 != null && c2 != null && c1.SequenceEqual(c2)),
                c => c.Aggregate(0, (a, v) => HashCode.Combine(a, v.GetHashCode())),
                c => c.ToList()));

        builder.HasOne(e => e.Venue)
            .WithMany(v => v.Exhibitions)
            .HasForeignKey(e => e.VenueId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(e => new { e.Type, e.Status, e.StartDate });
        builder.HasIndex(e => new { e.Type, e.IsFeatured, e.Status, e.EndDate });
        builder.HasIndex(e => new { e.StartDate, e.EndDate });
    }
}
