using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public static class LegalPageSeedIds
{
    public static readonly DateTime SeedDateUtc = new(2026, 12, 8, 0, 0, 0, DateTimeKind.Utc);
    public const string PlaceholderHtml = "<p>[TODO: legal text to be provided by the client / their lawyer]</p>";
    public const string PlaceholderTitle = "[TODO]";

    public static readonly Guid PrivacyId = Guid.Parse("eeee0001-0000-0000-0000-000000000001");
    public static readonly Guid KvkkId = Guid.Parse("eeee0001-0000-0000-0000-000000000002");
    public static readonly Guid TermsId = Guid.Parse("eeee0001-0000-0000-0000-000000000003");
    public static readonly Guid CookiesId = Guid.Parse("eeee0001-0000-0000-0000-000000000004");
}

public class LegalPageConfiguration : IEntityTypeConfiguration<LegalPage>
{
    public void Configure(EntityTypeBuilder<LegalPage> builder)
    {
        builder.ToTable("LegalPages");
        builder.HasKey(p => p.Id);

        builder.Property(p => p.Kind).HasConversion<int>().IsRequired();
        builder.Property(p => p.Slug).IsRequired().HasMaxLength(80);
        builder.Property(p => p.IsPublished).IsRequired().HasDefaultValue(false);
        builder.Property(p => p.HasBeenPublished).IsRequired().HasDefaultValue(false);
        builder.Property(p => p.ShowInFooter).IsRequired().HasDefaultValue(true);
        builder.Property(p => p.FooterOrder).IsRequired().HasDefaultValue(0);
        builder.Property(p => p.RowVersion).IsRequired().HasMaxLength(64).IsConcurrencyToken();

        builder.HasIndex(p => p.Slug).IsUnique();
        builder.HasIndex(p => p.Kind)
            .IsUnique()
            .HasFilter("Kind <> 5");

        builder.HasIndex(p => new { p.IsPublished, p.ShowInFooter, p.FooterOrder });

        builder.HasData(
            new LegalPage
            {
                Id = LegalPageSeedIds.PrivacyId,
                Kind = LegalPageKind.PrivacyPolicy,
                Slug = "privacy-policy",
                IsPublished = false,
                HasBeenPublished = false,
                ShowInFooter = true,
                FooterOrder = 1,
                RowVersion = "legal-privacy-v1",
                CreatedAtUtc = LegalPageSeedIds.SeedDateUtc,
                CreatedBy = "system-migration"
            },
            new LegalPage
            {
                Id = LegalPageSeedIds.KvkkId,
                Kind = LegalPageKind.Kvkk,
                Slug = "kvkk",
                IsPublished = false,
                HasBeenPublished = false,
                ShowInFooter = true,
                FooterOrder = 2,
                RowVersion = "legal-kvkk-v1",
                CreatedAtUtc = LegalPageSeedIds.SeedDateUtc,
                CreatedBy = "system-migration"
            },
            new LegalPage
            {
                Id = LegalPageSeedIds.TermsId,
                Kind = LegalPageKind.Terms,
                Slug = "terms",
                IsPublished = false,
                HasBeenPublished = false,
                ShowInFooter = true,
                FooterOrder = 3,
                RowVersion = "legal-terms-v1",
                CreatedAtUtc = LegalPageSeedIds.SeedDateUtc,
                CreatedBy = "system-migration"
            },
            new LegalPage
            {
                Id = LegalPageSeedIds.CookiesId,
                Kind = LegalPageKind.Cookies,
                Slug = "cookies",
                IsPublished = false,
                HasBeenPublished = false,
                ShowInFooter = true,
                FooterOrder = 4,
                RowVersion = "legal-cookies-v1",
                CreatedAtUtc = LegalPageSeedIds.SeedDateUtc,
                CreatedBy = "system-migration"
            });
    }
}

public class LegalPageTranslationConfiguration : IEntityTypeConfiguration<LegalPageTranslation>
{
    public void Configure(EntityTypeBuilder<LegalPageTranslation> builder)
    {
        builder.ToTable("LegalPageTranslations");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Locale).IsRequired().HasMaxLength(10);
        builder.Property(t => t.Title).IsRequired().HasMaxLength(200);
        builder.Property(t => t.ContentHtml);
        builder.Property(t => t.SeoTitle).HasMaxLength(70);
        builder.Property(t => t.SeoDescription).HasMaxLength(170);

        builder.HasOne(t => t.LegalPage)
            .WithMany(p => p.Translations)
            .HasForeignKey(t => t.LegalPageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(t => new { t.LegalPageId, t.Locale }).IsUnique();

        builder.HasData(
            SeedTranslationsForPage(LegalPageSeedIds.PrivacyId, "eeee0010", "سياسة الخصوصية")
                .Concat(SeedTranslationsForPage(LegalPageSeedIds.KvkkId, "eeee0020", "إشعار KVKK"))
                .Concat(SeedTranslationsForPage(LegalPageSeedIds.TermsId, "eeee0030", "الشروط والأحكام"))
                .Concat(SeedTranslationsForPage(LegalPageSeedIds.CookiesId, "eeee0040", "سياسة ملفات تعريف الارتباط"))
                .ToArray()
        );
    }

    private static LegalPageTranslation[] SeedTranslationsForPage(Guid pageId, string guidPrefix, string arabicTitle) =>
    [
        new LegalPageTranslation
        {
            Id = Guid.Parse($"{guidPrefix}-0000-0000-0000-000000000001"),
            LegalPageId = pageId,
            Locale = "ar",
            Title = arabicTitle,
            ContentHtml = LegalPageSeedIds.PlaceholderHtml
        },
        new LegalPageTranslation
        {
            Id = Guid.Parse($"{guidPrefix}-0000-0000-0000-000000000002"),
            LegalPageId = pageId,
            Locale = "en",
            Title = LegalPageSeedIds.PlaceholderTitle,
            ContentHtml = LegalPageSeedIds.PlaceholderHtml
        },
        new LegalPageTranslation
        {
            Id = Guid.Parse($"{guidPrefix}-0000-0000-0000-000000000003"),
            LegalPageId = pageId,
            Locale = "tr",
            Title = LegalPageSeedIds.PlaceholderTitle,
            ContentHtml = LegalPageSeedIds.PlaceholderHtml
        }
    ];
}

public class LegalPageRevisionConfiguration : IEntityTypeConfiguration<LegalPageRevision>
{
    public void Configure(EntityTypeBuilder<LegalPageRevision> builder)
    {
        builder.ToTable("LegalPageRevisions");
        builder.HasKey(r => r.Id);

        builder.Property(r => r.Locale).IsRequired().HasMaxLength(10);
        builder.Property(r => r.ContentHtml).IsRequired();
        builder.Property(r => r.TitleSnapshot).IsRequired().HasMaxLength(200);
        builder.Property(r => r.ChangedBy).HasMaxLength(256);
        builder.Property(r => r.ChangedAtUtc).IsRequired();
        builder.Property(r => r.ContentHash).IsRequired().HasMaxLength(64);
        builder.Property(r => r.Reason).HasConversion<int>().IsRequired();

        builder.HasOne(r => r.LegalPage)
            .WithMany(p => p.Revisions)
            .HasForeignKey(r => r.LegalPageId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(r => new { r.LegalPageId, r.Locale, r.ChangedAtUtc });
    }
}
