using Booths.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public static class HomeSectionsSeedIds
{
    public static readonly DateTime SeedDateUtc = new(2026, 12, 4, 0, 0, 0, DateTimeKind.Utc);

    public static readonly Guid ServicesSectionId = Guid.Parse("cccc0001-0000-0000-0000-000000000001");
    public static readonly Guid TestimonialsSectionId = Guid.Parse("cccc0001-0000-0000-0000-000000000002");
    public static readonly Guid GallerySectionId = Guid.Parse("cccc0001-0000-0000-0000-000000000003");

    public static readonly Guid Service1Id = Guid.Parse("cccc0002-0000-0000-0000-000000000001");
    public static readonly Guid Service2Id = Guid.Parse("cccc0002-0000-0000-0000-000000000002");
    public static readonly Guid Service3Id = Guid.Parse("cccc0002-0000-0000-0000-000000000003");
    public static readonly Guid Service4Id = Guid.Parse("cccc0002-0000-0000-0000-000000000004");

    public static readonly Guid ContactCtaId = Guid.Parse("cccc0003-0000-0000-0000-000000000001");
    public static readonly Guid Benefit1Id = Guid.Parse("cccc0003-0000-0000-0000-000000000011");
    public static readonly Guid Benefit2Id = Guid.Parse("cccc0003-0000-0000-0000-000000000012");
    public static readonly Guid Benefit3Id = Guid.Parse("cccc0003-0000-0000-0000-000000000013");
}

public class HomeSectionSettingConfiguration : IEntityTypeConfiguration<HomeSectionSetting>
{
    public void Configure(EntityTypeBuilder<HomeSectionSetting> builder)
    {
        builder.ToTable("HomeSectionSettings");
        builder.HasKey(s => s.Id);
        builder.HasIndex(s => s.SectionKey).IsUnique();
        builder.Property(s => s.RowVersion).IsRequired().HasMaxLength(64).IsConcurrencyToken();

        builder.HasData(
            new HomeSectionSetting
            {
                Id = HomeSectionsSeedIds.ServicesSectionId,
                SectionKey = HomeSectionKey.Services,
                IsVisible = true,
                RowVersion = "sec-services-v1",
                CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc,
                CreatedBy = "system-migration"
            },
            new HomeSectionSetting
            {
                Id = HomeSectionsSeedIds.TestimonialsSectionId,
                SectionKey = HomeSectionKey.Testimonials,
                IsVisible = true,
                RowVersion = "sec-testimonials-v1",
                CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc,
                CreatedBy = "system-migration"
            },
            new HomeSectionSetting
            {
                Id = HomeSectionsSeedIds.GallerySectionId,
                SectionKey = HomeSectionKey.Gallery,
                IsVisible = true,
                RowVersion = "sec-gallery-v1",
                CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc,
                CreatedBy = "system-migration"
            });
    }
}

public class HomeSectionTranslationConfiguration : IEntityTypeConfiguration<HomeSectionTranslation>
{
    public void Configure(EntityTypeBuilder<HomeSectionTranslation> builder)
    {
        builder.ToTable("HomeSectionTranslations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(200);
        builder.Property(t => t.Subtitle).HasMaxLength(300);

        builder.HasOne(t => t.HomeSectionSetting)
            .WithMany(s => s.Translations)
            .HasForeignKey(t => t.HomeSectionSettingId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.HomeSectionSettingId, t.Locale }).IsUnique();

        builder.HasData(
            // Services section
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000001"), HomeSectionSettingId = HomeSectionsSeedIds.ServicesSectionId, Locale = "ar", Title = "خدماتنا", Subtitle = "حلول متكاملة لتنظيم المعارض والفعاليات" },
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000002"), HomeSectionSettingId = HomeSectionsSeedIds.ServicesSectionId, Locale = "en", Title = "[TODO: Services Title]", Subtitle = "[TODO: Services Subtitle]" },
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000003"), HomeSectionSettingId = HomeSectionsSeedIds.ServicesSectionId, Locale = "tr", Title = "[TODO: Hizmetler Başlığı]", Subtitle = "[TODO: Alt Başlık]" },
            // Testimonials section
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000011"), HomeSectionSettingId = HomeSectionsSeedIds.TestimonialsSectionId, Locale = "ar", Title = "آراء عملائنا", Subtitle = "ماذا يقول شركاؤنا عن تجربتهم معنا" },
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000012"), HomeSectionSettingId = HomeSectionsSeedIds.TestimonialsSectionId, Locale = "en", Title = "[TODO: Client Testimonials]", Subtitle = "[TODO: Testimonials Subtitle]" },
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000013"), HomeSectionSettingId = HomeSectionsSeedIds.TestimonialsSectionId, Locale = "tr", Title = "[TODO: Müşteri Yorumları]", Subtitle = "[TODO: Alt Başlık]" },
            // Gallery section
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000021"), HomeSectionSettingId = HomeSectionsSeedIds.GallerySectionId, Locale = "ar", Title = "من معارضنا", Subtitle = "لقطات من فعاليات سابقة" },
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000022"), HomeSectionSettingId = HomeSectionsSeedIds.GallerySectionId, Locale = "en", Title = "[TODO: From Our Exhibitions]", Subtitle = "[TODO: Gallery Subtitle]" },
            new HomeSectionTranslation { Id = Guid.Parse("cccc0010-0000-0000-0000-000000000023"), HomeSectionSettingId = HomeSectionsSeedIds.GallerySectionId, Locale = "tr", Title = "[TODO: Fuarlarımızdan]", Subtitle = "[TODO: Galeri Alt Başlığı]" });
    }
}

public class ServicePageConfiguration : IEntityTypeConfiguration<ServicePage>
{
    public void Configure(EntityTypeBuilder<ServicePage> builder)
    {
        builder.ToTable("ServicePages");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.Slug).IsRequired().HasMaxLength(150);
        builder.HasIndex(s => s.Slug).IsUnique();
        builder.Property(s => s.IconKey).IsRequired().HasMaxLength(50);
        builder.Property(s => s.CoverImageUrl).HasMaxLength(500);
        builder.Property(s => s.CoverImageThumbUrl).HasMaxLength(500);
        builder.Property(s => s.CtaMode).HasConversion<int>();
        builder.Property(s => s.CtaCustomUrl).HasMaxLength(500);
        builder.Property(s => s.RowVersion).IsRequired().HasMaxLength(64).IsConcurrencyToken();

        builder.HasData(
            new ServicePage { Id = HomeSectionsSeedIds.Service1Id, Slug = "b2b-exhibitions", IconKey = "briefcase", SortOrder = 0, ShowOnHome = false, HomeSortOrder = 0, ShowInNavigation = true, IsPublished = false, CtaMode = ServicePageCtaMode.WhatsApp, RowVersion = "sp-1-v2", CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc, CreatedBy = "system-migration" },
            new ServicePage { Id = HomeSectionsSeedIds.Service2Id, Slug = "booth-design", IconKey = "calendar", SortOrder = 1, ShowOnHome = true, HomeSortOrder = 1, ShowInNavigation = true, IsPublished = true, CtaMode = ServicePageCtaMode.WhatsApp, RowVersion = "sp-2-v1", CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc, CreatedBy = "system-migration" },
            new ServicePage { Id = HomeSectionsSeedIds.Service3Id, Slug = "trade-delegations", IconKey = "globe", SortOrder = 2, ShowOnHome = true, HomeSortOrder = 2, ShowInNavigation = true, IsPublished = true, CtaMode = ServicePageCtaMode.WhatsApp, RowVersion = "sp-3-v1", CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc, CreatedBy = "system-migration" },
            new ServicePage { Id = HomeSectionsSeedIds.Service4Id, Slug = "travel-hospitality", IconKey = "users", SortOrder = 3, ShowOnHome = true, HomeSortOrder = 3, ShowInNavigation = true, IsPublished = true, CtaMode = ServicePageCtaMode.WhatsApp, RowVersion = "sp-4-v1", CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc, CreatedBy = "system-migration" });
    }
}

public class ServicePageTranslationConfiguration : IEntityTypeConfiguration<ServicePageTranslation>
{
    public void Configure(EntityTypeBuilder<ServicePageTranslation> builder)
    {
        builder.ToTable("ServicePageTranslations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(150);
        builder.Property(t => t.ShortDescription).HasMaxLength(300);
        builder.Property(t => t.Description).HasMaxLength(4000);
        builder.Property(t => t.Intro).HasMaxLength(1000);
        builder.Property(t => t.CoverImageAlt).HasMaxLength(250);
        builder.Property(t => t.SeoTitle).HasMaxLength(160);
        builder.Property(t => t.SeoDescription).HasMaxLength(320);
        builder.Property(t => t.ExhibitionsSectionTitle).HasMaxLength(200);
        builder.Property(t => t.EmptyTitle).HasMaxLength(200);
        builder.Property(t => t.EmptyText).HasMaxLength(500);
        builder.Property(t => t.CtaTitle).HasMaxLength(200);
        builder.Property(t => t.CtaText).HasMaxLength(500);
        builder.Property(t => t.CtaButtonLabel).HasMaxLength(100);

        builder.HasOne(t => t.ServicePage)
            .WithMany(s => s.Translations)
            .HasForeignKey(t => t.ServicePageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.ServicePageId, t.Locale }).IsUnique();

        builder.HasData(
            new ServicePageTranslation
            {
                Id = Guid.Parse("cccc0020-0000-0000-0000-000000000001"),
                ServicePageId = HomeSectionsSeedIds.Service1Id,
                Locale = "ar",
                Title = "معارض الـ B2B",
                ShortDescription = "معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية",
                Intro = "معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية، حيث تلتقي الشركات لبناء علاقات تجارية مثمرة",
                ExhibitionsSectionTitle = "معارض الـ B2B القادمة",
                EmptyTitle = "لا توجد معارض B2B متاحة حالياً",
                EmptyText = "نعمل على تنظيم معارض الـ B2B جديدة قريباً",
                CtaTitle = "هل تريد تنظيم معرض B2B؟",
                CtaText = "نحن متخصصون في تنظيم معارض الأعمال التجارية وربط الشركات ببعضها البعض",
                CtaButtonLabel = "تحدث مع خبرائنا",
                SeoTitle = "معارض الـ B2B | هلا إكسبو",
                SeoDescription = "معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية، حيث تلتقي الشركات لبناء علاقات تجارية مثمرة"
            },
            new ServicePageTranslation
            {
                Id = Guid.Parse("cccc0020-0000-0000-0000-000000000002"),
                ServicePageId = HomeSectionsSeedIds.Service1Id,
                Locale = "en",
                Title = "[TODO: B2B Exhibitions]",
                ShortDescription = "[TODO: Short description]",
                Intro = "[TODO: B2B Exhibitions intro]",
                ExhibitionsSectionTitle = "[TODO: Upcoming B2B Exhibitions]",
                EmptyTitle = "[TODO: No B2B exhibitions currently available]",
                EmptyText = "[TODO: We are working on organizing new B2B exhibitions soon]",
                CtaTitle = "[TODO: Want to organize a B2B exhibition?]",
                CtaText = "[TODO: CTA description]",
                CtaButtonLabel = "[TODO: Talk to our experts]",
                SeoTitle = "[TODO: B2B Exhibitions]",
                SeoDescription = "[TODO: B2B Exhibitions SEO description]"
            },
            new ServicePageTranslation
            {
                Id = Guid.Parse("cccc0020-0000-0000-0000-000000000003"),
                ServicePageId = HomeSectionsSeedIds.Service1Id,
                Locale = "tr",
                Title = "[TODO: B2B Fuarlar]",
                ShortDescription = "[TODO: Kısa açıklama]",
                Intro = "[TODO: B2B Fuarlar giriş]",
                ExhibitionsSectionTitle = "[TODO: Yaklaşan B2B Fuarlar]",
                EmptyTitle = "[TODO: Şu anda uygun B2B fuar bulunmamaktadır]",
                EmptyText = "[TODO: Yakında yeni B2B fuarlar düzenliyoruz]",
                CtaTitle = "[TODO: B2B fuar düzenlemek ister misiniz?]",
                CtaText = "[TODO: CTA açıklaması]",
                CtaButtonLabel = "[TODO: Uzmanlarımızla konuşun]",
                SeoTitle = "[TODO: B2B Fuarlar]",
                SeoDescription = "[TODO: B2B Fuarlar SEO açıklaması]"
            },

            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000011"), ServicePageId = HomeSectionsSeedIds.Service2Id, Locale = "ar", Title = "حجز وتصميم الأجنحة", ShortDescription = "حجز المساحات وتصميم وتنفيذ أجنحة احترافية تعكس هوية علامتك" },
            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000012"), ServicePageId = HomeSectionsSeedIds.Service2Id, Locale = "en", Title = "[TODO: Booth Design & Booking]", ShortDescription = "[TODO: Short description]" },
            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000013"), ServicePageId = HomeSectionsSeedIds.Service2Id, Locale = "tr", Title = "[TODO: Stand Tasarımı ve Kiralama]", ShortDescription = "[TODO: Kısa açıklama]" },

            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000021"), ServicePageId = HomeSectionsSeedIds.Service3Id, Locale = "ar", Title = "الوفود التجارية", ShortDescription = "استقطاب وتنظيم الوفود التجارية وربط المشترين بالمصنعين" },
            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000022"), ServicePageId = HomeSectionsSeedIds.Service3Id, Locale = "en", Title = "[TODO: Trade Delegations]", ShortDescription = "[TODO: Short description]" },
            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000023"), ServicePageId = HomeSectionsSeedIds.Service3Id, Locale = "tr", Title = "[TODO: Ticari Heyetler]", ShortDescription = "[TODO: Kısa açıklama]" },

            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000031"), ServicePageId = HomeSectionsSeedIds.Service4Id, Locale = "ar", Title = "السفر والإقامة", ShortDescription = "حجوزات الفنادق والاستقبال من المطار والمرافقة اللوجستية الكاملة" },
            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000032"), ServicePageId = HomeSectionsSeedIds.Service4Id, Locale = "en", Title = "[TODO: Travel & Hospitality]", ShortDescription = "[TODO: Short description]" },
            new ServicePageTranslation { Id = Guid.Parse("cccc0020-0000-0000-0000-000000000033"), ServicePageId = HomeSectionsSeedIds.Service4Id, Locale = "tr", Title = "[TODO: Seyahat ve Konaklama]", ShortDescription = "[TODO: Kısa açıklama]" });
    }
}

public class ServicePageBenefitConfiguration : IEntityTypeConfiguration<ServicePageBenefit>
{
    public void Configure(EntityTypeBuilder<ServicePageBenefit> builder)
    {
        builder.ToTable("ServicePageBenefits");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.IconKey).IsRequired().HasMaxLength(50);

        builder.HasOne(b => b.ServicePage)
            .WithMany(s => s.Benefits)
            .HasForeignKey(b => b.ServicePageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(b => new { b.ServicePageId, b.SortOrder });

        builder.HasData(
            new ServicePageBenefit { Id = Guid.Parse("cccc0050-0000-0000-0000-000000000001"), ServicePageId = HomeSectionsSeedIds.Service1Id, IconKey = "handshake", SortOrder = 0 },
            new ServicePageBenefit { Id = Guid.Parse("cccc0050-0000-0000-0000-000000000002"), ServicePageId = HomeSectionsSeedIds.Service1Id, IconKey = "calendar", SortOrder = 1 },
            new ServicePageBenefit { Id = Guid.Parse("cccc0050-0000-0000-0000-000000000003"), ServicePageId = HomeSectionsSeedIds.Service1Id, IconKey = "map-pin", SortOrder = 2 });
    }
}

public class ServicePageBenefitTranslationConfiguration : IEntityTypeConfiguration<ServicePageBenefitTranslation>
{
    public void Configure(EntityTypeBuilder<ServicePageBenefitTranslation> builder)
    {
        builder.ToTable("ServicePageBenefitTranslations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(150);
        builder.Property(t => t.Description).HasMaxLength(400);

        builder.HasOne(t => t.ServicePageBenefit)
            .WithMany(b => b.Translations)
            .HasForeignKey(t => t.ServicePageBenefitId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.ServicePageBenefitId, t.Locale }).IsUnique();

        builder.HasData(
            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000001"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000001"), Locale = "ar", Title = "شراكات استراتيجية", Description = "بناء علاقات تجارية طويلة الأمد مع شركاء موثوقين" },
            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000002"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000001"), Locale = "en", Title = "[TODO: Strategic Partnerships]", Description = "[TODO: Benefit description]" },
            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000003"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000001"), Locale = "tr", Title = "[TODO: Stratejik Ortaklıklar]", Description = "[TODO: Fayda açıklaması]" },

            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000011"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000002"), Locale = "ar", Title = "لقاءات مجدولة", Description = "جلسات أعمال منظمة ومجدولة مسبقاً لضمان الفعالية" },
            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000012"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000002"), Locale = "en", Title = "[TODO: Scheduled Meetings]", Description = "[TODO: Benefit description]" },
            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000013"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000002"), Locale = "tr", Title = "[TODO: Planlı Toplantılar]", Description = "[TODO: Fayda açıklaması]" },

            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000021"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000003"), Locale = "ar", Title = "مواقع مميزة", Description = "في أهم المراكز التجارية والاقتصادية بالمنطقة" },
            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000022"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000003"), Locale = "en", Title = "[TODO: Prime Locations]", Description = "[TODO: Benefit description]" },
            new ServicePageBenefitTranslation { Id = Guid.Parse("cccc0051-0000-0000-0000-000000000023"), ServicePageBenefitId = Guid.Parse("cccc0050-0000-0000-0000-000000000003"), Locale = "tr", Title = "[TODO: Seçkin Konumlar]", Description = "[TODO: Fayda açıklaması]" });
    }
}

public class ServicePageExhibitionConfiguration : IEntityTypeConfiguration<ServicePageExhibition>
{
    public void Configure(EntityTypeBuilder<ServicePageExhibition> builder)
    {
        builder.ToTable("ServicePageExhibitions");
        builder.HasKey(se => se.Id);

        builder.HasOne(se => se.ServicePage)
            .WithMany(s => s.Exhibitions)
            .HasForeignKey(se => se.ServicePageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(se => se.Exhibition)
            .WithMany()
            .HasForeignKey(se => se.ExhibitionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(se => new { se.ServicePageId, se.ExhibitionId }).IsUnique();
        builder.HasIndex(se => new { se.ServicePageId, se.SortOrder });
    }
}

public class TestimonialConfiguration : IEntityTypeConfiguration<Testimonial>
{
    public void Configure(EntityTypeBuilder<Testimonial> builder)
    {
        builder.ToTable("Testimonials");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.AuthorName).IsRequired().HasMaxLength(120);
        builder.Property(t => t.AvatarUrl).HasMaxLength(500);
        builder.Property(t => t.RowVersion).IsRequired().HasMaxLength(64).IsConcurrencyToken();
        builder.HasIndex(t => new { t.IsActive, t.SortOrder });
    }
}

public class TestimonialTranslationConfiguration : IEntityTypeConfiguration<TestimonialTranslation>
{
    public void Configure(EntityTypeBuilder<TestimonialTranslation> builder)
    {
        builder.ToTable("TestimonialTranslations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.AuthorRole).HasMaxLength(150);
        builder.Property(t => t.Quote).IsRequired().HasMaxLength(400);

        builder.HasOne(t => t.Testimonial)
            .WithMany(x => x.Translations)
            .HasForeignKey(t => t.TestimonialId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.TestimonialId, t.Locale }).IsUnique();
    }
}

public class GalleryImageConfiguration : IEntityTypeConfiguration<GalleryImage>
{
    public void Configure(EntityTypeBuilder<GalleryImage> builder)
    {
        builder.ToTable("GalleryImages");
        builder.HasKey(g => g.Id);
        builder.Property(g => g.ImageUrl).IsRequired().HasMaxLength(500);
        builder.Property(g => g.ThumbUrl).HasMaxLength(500);
        builder.Property(g => g.RowVersion).IsRequired().HasMaxLength(64).IsConcurrencyToken();
        builder.HasIndex(g => new { g.IsActive, g.SortOrder });
    }
}

public class GalleryImageTranslationConfiguration : IEntityTypeConfiguration<GalleryImageTranslation>
{
    public void Configure(EntityTypeBuilder<GalleryImageTranslation> builder)
    {
        builder.ToTable("GalleryImageTranslations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.AltText).IsRequired().HasMaxLength(200);
        builder.Property(t => t.Caption).HasMaxLength(300);

        builder.HasOne(t => t.GalleryImage)
            .WithMany(g => g.Translations)
            .HasForeignKey(t => t.GalleryImageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.GalleryImageId, t.Locale }).IsUnique();
    }
}

public class HomeContactCtaConfiguration : IEntityTypeConfiguration<HomeContactCta>
{
    public void Configure(EntityTypeBuilder<HomeContactCta> builder)
    {
        builder.ToTable("HomeContactCtas");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.RowVersion).IsRequired().HasMaxLength(64).IsConcurrencyToken();

        builder.HasData(new HomeContactCta
        {
            Id = HomeSectionsSeedIds.ContactCtaId,
            IsVisible = true,
            RowVersion = "cta-v1",
            CreatedAtUtc = HomeSectionsSeedIds.SeedDateUtc,
            CreatedBy = "system-migration"
        });
    }
}

public class HomeContactCtaTranslationConfiguration : IEntityTypeConfiguration<HomeContactCtaTranslation>
{
    public void Configure(EntityTypeBuilder<HomeContactCtaTranslation> builder)
    {
        builder.ToTable("HomeContactCtaTranslations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(200);
        builder.Property(t => t.Intro).HasMaxLength(400);

        builder.HasOne(t => t.HomeContactCta)
            .WithMany(c => c.Translations)
            .HasForeignKey(t => t.HomeContactCtaId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.HomeContactCtaId, t.Locale }).IsUnique();

        builder.HasData(
            new HomeContactCtaTranslation { Id = Guid.Parse("cccc0030-0000-0000-0000-000000000001"), HomeContactCtaId = HomeSectionsSeedIds.ContactCtaId, Locale = "ar", Title = "هل ترغب بتنظيم معرضك القادم معنا؟", Intro = "[TODO: figure to be confirmed by the client]" },
            new HomeContactCtaTranslation { Id = Guid.Parse("cccc0030-0000-0000-0000-000000000002"), HomeContactCtaId = HomeSectionsSeedIds.ContactCtaId, Locale = "en", Title = "[TODO: Ready to organize your next exhibition with us?]", Intro = "[TODO: figure to be confirmed by the client]" },
            new HomeContactCtaTranslation { Id = Guid.Parse("cccc0030-0000-0000-0000-000000000003"), HomeContactCtaId = HomeSectionsSeedIds.ContactCtaId, Locale = "tr", Title = "[TODO: Bir sonraki fuarınızı bizimle düzenlemek ister misiniz?]", Intro = "[TODO: figure to be confirmed by the client]" });
    }
}

public class HomeContactCtaBenefitConfiguration : IEntityTypeConfiguration<HomeContactCtaBenefit>
{
    public void Configure(EntityTypeBuilder<HomeContactCtaBenefit> builder)
    {
        builder.ToTable("HomeContactCtaBenefits");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.IconKey).IsRequired().HasMaxLength(50);

        builder.HasOne(b => b.HomeContactCta)
            .WithMany(c => c.Benefits)
            .HasForeignKey(b => b.HomeContactCtaId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasData(
            new HomeContactCtaBenefit { Id = HomeSectionsSeedIds.Benefit1Id, HomeContactCtaId = HomeSectionsSeedIds.ContactCtaId, IconKey = "trending-up", SortOrder = 0 },
            new HomeContactCtaBenefit { Id = HomeSectionsSeedIds.Benefit2Id, HomeContactCtaId = HomeSectionsSeedIds.ContactCtaId, IconKey = "share", SortOrder = 1 },
            new HomeContactCtaBenefit { Id = HomeSectionsSeedIds.Benefit3Id, HomeContactCtaId = HomeSectionsSeedIds.ContactCtaId, IconKey = "shield-check", SortOrder = 2 });
    }
}

public class HomeContactCtaBenefitTranslationConfiguration : IEntityTypeConfiguration<HomeContactCtaBenefitTranslation>
{
    public void Configure(EntityTypeBuilder<HomeContactCtaBenefitTranslation> builder)
    {
        builder.ToTable("HomeContactCtaBenefitTranslations");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(150);
        builder.Property(t => t.Description).HasMaxLength(300);

        builder.HasOne(t => t.HomeContactCtaBenefit)
            .WithMany(b => b.Translations)
            .HasForeignKey(t => t.HomeContactCtaBenefitId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.HomeContactCtaBenefitId, t.Locale }).IsUnique();

        builder.HasData(
            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000001"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit1Id, Locale = "ar", Title = "زيادة مبيعاتك", Description = "وصول مباشر لآلاف العملاء المحتملين" },
            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000002"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit1Id, Locale = "en", Title = "[TODO: Benefit 1 Title]", Description = "[TODO: Benefit 1 Description]" },
            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000003"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit1Id, Locale = "tr", Title = "[TODO: Avantaj 1 Başlık]", Description = "[TODO: Avantaj 1 Açıklama]" },

            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000011"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit2Id, Locale = "ar", Title = "بناء شبكة علاقات", Description = "التواصل مع شركاء أعمال جدد" },
            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000012"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit2Id, Locale = "en", Title = "[TODO: Benefit 2 Title]", Description = "[TODO: Benefit 2 Description]" },
            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000013"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit2Id, Locale = "tr", Title = "[TODO: Avantaj 2 Başlık]", Description = "[TODO: Avantaj 2 Açıklama]" },

            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000021"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit3Id, Locale = "ar", Title = "خدمة شاملة", Description = "من التخطيط إلى التنفيذ والمتابعة" },
            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000022"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit3Id, Locale = "en", Title = "[TODO: Benefit 3 Title]", Description = "[TODO: Benefit 3 Description]" },
            new HomeContactCtaBenefitTranslation { Id = Guid.Parse("cccc0040-0000-0000-0000-000000000023"), HomeContactCtaBenefitId = HomeSectionsSeedIds.Benefit3Id, Locale = "tr", Title = "[TODO: Avantaj 3 Başlık]", Description = "[TODO: Avantaj 3 Açıklama]" });
    }
}

public static class HomeStatsSeedIds
{
    public static readonly Guid SectionId = Guid.Parse("dddd0001-0000-0000-0000-000000000004");
    public static readonly Guid Stat1Id = Guid.Parse("dddd0010-0000-0000-0000-000000000001");
    public static readonly Guid Stat2Id = Guid.Parse("dddd0010-0000-0000-0000-000000000002");
    public static readonly Guid Stat3Id = Guid.Parse("dddd0010-0000-0000-0000-000000000003");
    public static readonly Guid Stat4Id = Guid.Parse("dddd0010-0000-0000-0000-000000000004");
    public static readonly DateTime SeedTimestamp = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
}

public class HomeStatsSectionSettingSeedConfiguration : IEntityTypeConfiguration<HomeSectionSetting>
{
    public void Configure(EntityTypeBuilder<HomeSectionSetting> builder)
    {
        builder.HasData(new HomeSectionSetting
        {
            Id = HomeStatsSeedIds.SectionId,
            SectionKey = HomeSectionKey.Stats,
            IsVisible = true,
            RowVersion = "seedstatssection0000000000000001",
            CreatedAtUtc = HomeStatsSeedIds.SeedTimestamp
        });
    }
}

public class HomeStatItemConfiguration : IEntityTypeConfiguration<HomeStatItem>
{
    public void Configure(EntityTypeBuilder<HomeStatItem> builder)
    {
        builder.ToTable("HomeStatItems");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Suffix).HasMaxLength(20);
        builder.HasIndex(x => x.SortOrder);

        builder.HasData(
            new HomeStatItem { Id = HomeStatsSeedIds.Stat1Id, Value = 45, Suffix = "+", SortOrder = 1, IsVisible = true, CreatedAtUtc = HomeStatsSeedIds.SeedTimestamp },
            new HomeStatItem { Id = HomeStatsSeedIds.Stat2Id, Value = 2500, Suffix = "+", SortOrder = 2, IsVisible = true, CreatedAtUtc = HomeStatsSeedIds.SeedTimestamp },
            new HomeStatItem { Id = HomeStatsSeedIds.Stat3Id, Value = 150000, Suffix = "+", SortOrder = 3, IsVisible = true, CreatedAtUtc = HomeStatsSeedIds.SeedTimestamp },
            new HomeStatItem { Id = HomeStatsSeedIds.Stat4Id, Value = 60, Suffix = "+", SortOrder = 4, IsVisible = true, CreatedAtUtc = HomeStatsSeedIds.SeedTimestamp }
        );
    }
}

public class HomeStatItemTranslationConfiguration : IEntityTypeConfiguration<HomeStatItemTranslation>
{
    public void Configure(EntityTypeBuilder<HomeStatItemTranslation> builder)
    {
        builder.ToTable("HomeStatItemTranslations");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Locale).IsRequired().HasMaxLength(10);
        builder.Property(x => x.Label).IsRequired().HasMaxLength(150);

        builder.HasOne(x => x.HomeStatItem)
            .WithMany(s => s.Translations)
            .HasForeignKey(x => x.HomeStatItemId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => new { x.HomeStatItemId, x.Locale }).IsUnique();

        builder.HasData(
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000001"), HomeStatItemId = HomeStatsSeedIds.Stat1Id, Locale = "ar", Label = "معرض دولي سنوياً" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000002"), HomeStatItemId = HomeStatsSeedIds.Stat1Id, Locale = "en", Label = "International Exhibitions" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000003"), HomeStatItemId = HomeStatsSeedIds.Stat1Id, Locale = "tr", Label = "Yıllık Uluslararası Fuar" },

            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000011"), HomeStatItemId = HomeStatsSeedIds.Stat2Id, Locale = "ar", Label = "شركة عارضة ومشاركة" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000012"), HomeStatItemId = HomeStatsSeedIds.Stat2Id, Locale = "en", Label = "Exhibiting Companies" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000013"), HomeStatItemId = HomeStatsSeedIds.Stat2Id, Locale = "tr", Label = "Katılımcı ve Ortak Şirket" },

            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000021"), HomeStatItemId = HomeStatsSeedIds.Stat3Id, Locale = "ar", Label = "زائر ومشتري تجاري" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000022"), HomeStatItemId = HomeStatsSeedIds.Stat3Id, Locale = "en", Label = "Trade Visitors" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000023"), HomeStatItemId = HomeStatsSeedIds.Stat3Id, Locale = "tr", Label = "Ticari Ziyaretçi ve Alıcı" },

            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000031"), HomeStatItemId = HomeStatsSeedIds.Stat4Id, Locale = "ar", Label = "دولة ممثلة بالوفود" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000032"), HomeStatItemId = HomeStatsSeedIds.Stat4Id, Locale = "en", Label = "Participating Countries" },
            new HomeStatItemTranslation { Id = Guid.Parse("dddd0020-0000-0000-0000-000000000033"), HomeStatItemId = HomeStatsSeedIds.Stat4Id, Locale = "tr", Label = "Heyetlerle Temsil Edilen Ülke" }
        );
    }
}
