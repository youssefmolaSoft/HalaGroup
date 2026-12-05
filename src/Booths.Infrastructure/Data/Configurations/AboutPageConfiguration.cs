using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public static class AboutPageSeedIds
{
    public static readonly Guid SingletonId = Guid.Parse("aaaa0001-0000-0000-0000-000000000001");
    public static readonly Guid ArTranslationId = Guid.Parse("aaaa0001-0000-0000-0000-000000000011");
    public static readonly Guid EnTranslationId = Guid.Parse("aaaa0001-0000-0000-0000-000000000012");
    public static readonly Guid TrTranslationId = Guid.Parse("aaaa0001-0000-0000-0000-000000000013");
    public static readonly DateTime SeedDateUtc = new(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc);
}

public class AboutPageConfiguration : IEntityTypeConfiguration<AboutPage>
{
    public void Configure(EntityTypeBuilder<AboutPage> builder)
    {
        builder.ToTable("AboutPages");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.HeroImageUrl).HasMaxLength(500);
        builder.Property(a => a.HeroThumbUrl).HasMaxLength(500);
        builder.Property(a => a.StoryImageUrl).HasMaxLength(500);
        builder.Property(a => a.StoryThumbUrl).HasMaxLength(500);

        builder.Property(a => a.IsPublished)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(a => a.RowVersion)
            .IsRequired()
            .HasMaxLength(64)
            .IsConcurrencyToken();

        builder.HasData(new AboutPage
        {
            Id = AboutPageSeedIds.SingletonId,
            HeroImageUrl = null,
            HeroThumbUrl = null,
            StoryImageUrl = null,
            StoryThumbUrl = null,
            IsPublished = false,
            RowVersion = "about-v1",
            CreatedAtUtc = AboutPageSeedIds.SeedDateUtc,
            CreatedBy = "system-migration"
        });
    }
}

public class AboutPageTranslationConfiguration : IEntityTypeConfiguration<AboutPageTranslation>
{
    public void Configure(EntityTypeBuilder<AboutPageTranslation> builder)
    {
        builder.ToTable("AboutPageTranslations");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(200);
        builder.Property(t => t.Subtitle).HasMaxLength(500);
        builder.Property(t => t.Story);
        builder.Property(t => t.Vision).HasMaxLength(1000);
        builder.Property(t => t.Mission).HasMaxLength(1000);
        builder.Property(t => t.SeoTitle).HasMaxLength(200);
        builder.Property(t => t.SeoDescription).HasMaxLength(500);

        builder.HasOne(t => t.AboutPage)
            .WithMany(a => a.Translations)
            .HasForeignKey(t => t.AboutPageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.AboutPageId, t.Locale }).IsUnique();

        builder.HasData(
            new AboutPageTranslation
            {
                Id = AboutPageSeedIds.ArTranslationId,
                AboutPageId = AboutPageSeedIds.SingletonId,
                Locale = "ar",
                Title = string.Empty,
                Subtitle = null,
                Story = null,
                Vision = null,
                Mission = null,
                SeoTitle = null,
                SeoDescription = null
            },
            new AboutPageTranslation
            {
                Id = AboutPageSeedIds.EnTranslationId,
                AboutPageId = AboutPageSeedIds.SingletonId,
                Locale = "en",
                Title = string.Empty,
                Subtitle = null,
                Story = null,
                Vision = null,
                Mission = null,
                SeoTitle = null,
                SeoDescription = null
            },
            new AboutPageTranslation
            {
                Id = AboutPageSeedIds.TrTranslationId,
                AboutPageId = AboutPageSeedIds.SingletonId,
                Locale = "tr",
                Title = string.Empty,
                Subtitle = null,
                Story = null,
                Vision = null,
                Mission = null,
                SeoTitle = null,
                SeoDescription = null
            });
    }
}

public class AboutValueConfiguration : IEntityTypeConfiguration<AboutValue>
{
    public void Configure(EntityTypeBuilder<AboutValue> builder)
    {
        builder.ToTable("AboutValues");
        builder.HasKey(v => v.Id);

        builder.Property(v => v.IconKey).IsRequired().HasMaxLength(64);
        builder.Property(v => v.DisplayOrder).IsRequired();

        builder.HasOne(v => v.AboutPage)
            .WithMany(a => a.Values)
            .HasForeignKey(v => v.AboutPageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(v => new { v.AboutPageId, v.DisplayOrder });
    }
}

public class AboutValueTranslationConfiguration : IEntityTypeConfiguration<AboutValueTranslation>
{
    public void Configure(EntityTypeBuilder<AboutValueTranslation> builder)
    {
        builder.ToTable("AboutValueTranslations");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(150);
        builder.Property(t => t.Description).HasMaxLength(500);

        builder.HasOne(t => t.AboutValue)
            .WithMany(v => v.Translations)
            .HasForeignKey(t => t.AboutValueId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.AboutValueId, t.Locale }).IsUnique();
    }
}

public class AboutPageImageConfiguration : IEntityTypeConfiguration<AboutPageImage>
{
    public void Configure(EntityTypeBuilder<AboutPageImage> builder)
    {
        builder.ToTable("AboutPageImages");
        builder.HasKey(i => i.Id);

        builder.Property(i => i.ImageUrl).IsRequired().HasMaxLength(500);
        builder.Property(i => i.ThumbUrl).IsRequired().HasMaxLength(500);
        builder.Property(i => i.Width).IsRequired();
        builder.Property(i => i.Height).IsRequired();
        builder.Property(i => i.DisplayOrder).IsRequired();

        builder.HasOne(i => i.AboutPage)
            .WithMany(a => a.Images)
            .HasForeignKey(i => i.AboutPageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(i => new { i.AboutPageId, i.DisplayOrder });
    }
}

public class AboutPageImageTranslationConfiguration : IEntityTypeConfiguration<AboutPageImageTranslation>
{
    public void Configure(EntityTypeBuilder<AboutPageImageTranslation> builder)
    {
        builder.ToTable("AboutPageImageTranslations");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Caption).HasMaxLength(300);
        builder.Property(t => t.AltText).HasMaxLength(300);

        builder.HasOne(t => t.AboutPageImage)
            .WithMany(i => i.Translations)
            .HasForeignKey(t => t.AboutPageImageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.AboutPageImageId, t.Locale }).IsUnique();
    }
}
