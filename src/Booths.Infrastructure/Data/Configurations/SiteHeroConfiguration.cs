using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class SiteHeroSettingConfiguration : IEntityTypeConfiguration<SiteHeroSetting>
{
    public void Configure(EntityTypeBuilder<SiteHeroSetting> builder)
    {
        builder.ToTable("SiteHeroSettings");
        builder.HasKey(h => h.Id);

        builder.HasOne(h => h.HeroExhibition)
            .WithMany()
            .HasForeignKey(h => h.HeroExhibitionId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public class SiteHeroTranslationConfiguration : IEntityTypeConfiguration<SiteHeroTranslation>
{
    public void Configure(EntityTypeBuilder<SiteHeroTranslation> builder)
    {
        builder.ToTable("SiteHeroTranslations");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.Locale)
            .IsRequired()
            .HasMaxLength(10);

        builder.Property(t => t.Badge)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(t => t.TitlePart1)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(t => t.TitleHighlight)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(t => t.TitlePart2)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(t => t.Description)
            .IsRequired()
            .HasMaxLength(1000);

        builder.HasOne(t => t.SiteHeroSetting)
            .WithMany(h => h.Translations)
            .HasForeignKey(t => t.SiteHeroSettingId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.SiteHeroSettingId, t.Locale })
            .IsUnique();
    }
}
