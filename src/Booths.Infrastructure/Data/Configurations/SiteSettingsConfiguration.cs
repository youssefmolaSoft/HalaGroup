using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public static class SiteSettingsSeedIds
{
    public static readonly Guid SingletonId = Guid.Parse("bbbb0001-0000-0000-0000-000000000001");
    public static readonly Guid ArTranslationId = Guid.Parse("bbbb0001-0000-0000-0000-000000000011");
    public static readonly Guid EnTranslationId = Guid.Parse("bbbb0001-0000-0000-0000-000000000012");
    public static readonly Guid TrTranslationId = Guid.Parse("bbbb0001-0000-0000-0000-000000000013");
    public static readonly DateTime SeedDateUtc = new(2026, 12, 3, 0, 0, 0, DateTimeKind.Utc);
}

public class SiteSettingsConfiguration : IEntityTypeConfiguration<SiteSettings>
{
    public void Configure(EntityTypeBuilder<SiteSettings> builder)
    {
        builder.ToTable("SiteSettings");
        builder.HasKey(s => s.Id);

        builder.Property(s => s.Phone).HasMaxLength(20);
        builder.Property(s => s.Email).HasMaxLength(254);
        builder.Property(s => s.WhatsAppNumber).HasMaxLength(20);

        builder.Property(s => s.RowVersion)
            .IsRequired()
            .HasMaxLength(64)
            .IsConcurrencyToken();

        builder.HasData(new SiteSettings
        {
            Id = SiteSettingsSeedIds.SingletonId,
            Phone = null,
            Email = null,
            WhatsAppNumber = null,
            RowVersion = "settings-v1",
            CreatedAtUtc = SiteSettingsSeedIds.SeedDateUtc,
            CreatedBy = "system-migration"
        });
    }
}

public class SiteSettingsTranslationConfiguration : IEntityTypeConfiguration<SiteSettingsTranslation>
{
    public void Configure(EntityTypeBuilder<SiteSettingsTranslation> builder)
    {
        builder.ToTable("SiteSettingsTranslations");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Address).HasMaxLength(300);
        builder.Property(t => t.WhatsAppNote).HasMaxLength(100);
        builder.Property(t => t.HomeSeoTitle).HasMaxLength(70);
        builder.Property(t => t.HomeSeoDescription).HasMaxLength(170);
        builder.Property(t => t.HomeOgImageUrl).HasMaxLength(500);

        builder.HasOne(t => t.SiteSettings)
            .WithMany(s => s.Translations)
            .HasForeignKey(t => t.SiteSettingsId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.SiteSettingsId, t.Locale }).IsUnique();

        builder.HasData(
            new SiteSettingsTranslation
            {
                Id = SiteSettingsSeedIds.ArTranslationId,
                SiteSettingsId = SiteSettingsSeedIds.SingletonId,
                Locale = "ar",
                Address = null,
                HomeSeoTitle = "هلا جروب | تنظيم المعارض والمؤتمرات الدولية في تركيا",
                HomeSeoDescription = "تصفح المعارض والمؤتمرات القادمة مع هلا جروب في تركيا والمنطقة العربية، وتعرف على خدمات تنظيم الأجنحة والفعاليات والتواصل المباشر."
            },
            new SiteSettingsTranslation
            {
                Id = SiteSettingsSeedIds.EnTranslationId,
                SiteSettingsId = SiteSettingsSeedIds.SingletonId,
                Locale = "en",
                Address = null,
                HomeSeoTitle = "Hala Group | International Exhibitions in Turkey",
                HomeSeoDescription = "Explore upcoming exhibitions and conferences organized by Hala Group in Turkey and the Arab region, discover our services, and contact us."
            },
            new SiteSettingsTranslation
            {
                Id = SiteSettingsSeedIds.TrTranslationId,
                SiteSettingsId = SiteSettingsSeedIds.SingletonId,
                Locale = "tr",
                Address = null,
                HomeSeoTitle = "Hala Group | Türkiye'deki Uluslararası Fuarlar",
                HomeSeoDescription = "Hala Group ile Türkiye ve Arap bölgesindeki yaklaşan fuar ve konferansları keşfedin, hizmetlerimizi inceleyin ve bizimle iletişime geçin."
            });
    }
}

public class SocialLinkConfiguration : IEntityTypeConfiguration<SocialLink>
{
    public void Configure(EntityTypeBuilder<SocialLink> builder)
    {
        builder.ToTable("SocialLinks");
        builder.HasKey(l => l.Id);

        builder.Property(l => l.Platform)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(32);

        builder.Property(l => l.Url).IsRequired().HasMaxLength(500);
        builder.Property(l => l.DisplayOrder).IsRequired();
        builder.Property(l => l.IsActive).IsRequired().HasDefaultValue(true);

        builder.HasOne(l => l.SiteSettings)
            .WithMany(s => s.SocialLinks)
            .HasForeignKey(l => l.SiteSettingsId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(l => new { l.SiteSettingsId, l.Platform }).IsUnique();
        builder.HasIndex(l => new { l.SiteSettingsId, l.DisplayOrder });
    }
}
