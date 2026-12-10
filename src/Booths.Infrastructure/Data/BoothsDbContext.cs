using System.Data;
using Booths.Domain.Common;
using Booths.Domain.Entities;
using Booths.Domain.Entities.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Data;

public class BoothsDbContext : IdentityDbContext<ApplicationUser, ApplicationRole, Guid>
{
    public BoothsDbContext(DbContextOptions<BoothsDbContext> options) : base(options)
    {
    }

    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<SecurityAuditLog> SecurityAuditLogs => Set<SecurityAuditLog>();

    public DbSet<Exhibition> Exhibitions => Set<Exhibition>();
    public DbSet<ExhibitionTranslation> ExhibitionTranslations => Set<ExhibitionTranslation>();
    public DbSet<Venue> Venues => Set<Venue>();
    public DbSet<VenueTranslation> VenueTranslations => Set<VenueTranslation>();
    public DbSet<Sector> Sectors => Set<Sector>();
    public DbSet<SectorTranslation> SectorTranslations => Set<SectorTranslation>();
    public DbSet<ExhibitionSector> ExhibitionSectors => Set<ExhibitionSector>();
    public DbSet<VisitorService> VisitorServices => Set<VisitorService>();
    public DbSet<VisitorServiceTranslation> VisitorServiceTranslations => Set<VisitorServiceTranslation>();
    public DbSet<ExhibitionVisitorService> ExhibitionVisitorServices => Set<ExhibitionVisitorService>();
    public DbSet<SiteHeroSetting> SiteHeroSettings => Set<SiteHeroSetting>();
    public DbSet<SiteHeroTranslation> SiteHeroTranslations => Set<SiteHeroTranslation>();
    public DbSet<AboutPage> AboutPages => Set<AboutPage>();
    public DbSet<AboutPageTranslation> AboutPageTranslations => Set<AboutPageTranslation>();
    public DbSet<AboutValue> AboutValues => Set<AboutValue>();
    public DbSet<AboutValueTranslation> AboutValueTranslations => Set<AboutValueTranslation>();
    public DbSet<AboutPageImage> AboutPageImages => Set<AboutPageImage>();
    public DbSet<AboutPageImageTranslation> AboutPageImageTranslations => Set<AboutPageImageTranslation>();
    public DbSet<SiteSettings> SiteSettings => Set<SiteSettings>();
    public DbSet<SiteSettingsTranslation> SiteSettingsTranslations => Set<SiteSettingsTranslation>();
    public DbSet<SocialLink> SocialLinks => Set<SocialLink>();
    public DbSet<HomeSectionSetting> HomeSectionSettings => Set<HomeSectionSetting>();
    public DbSet<HomeSectionTranslation> HomeSectionTranslations => Set<HomeSectionTranslation>();
    public DbSet<ServicePage> ServicePages => Set<ServicePage>();
    public DbSet<ServicePageTranslation> ServicePageTranslations => Set<ServicePageTranslation>();
    public DbSet<ServicePageBenefit> ServicePageBenefits => Set<ServicePageBenefit>();
    public DbSet<ServicePageBenefitTranslation> ServicePageBenefitTranslations => Set<ServicePageBenefitTranslation>();
    public DbSet<ServicePageExhibition> ServicePageExhibitions => Set<ServicePageExhibition>();
    public DbSet<Testimonial> Testimonials => Set<Testimonial>();
    public DbSet<TestimonialTranslation> TestimonialTranslations => Set<TestimonialTranslation>();
    public DbSet<GalleryImage> GalleryImages => Set<GalleryImage>();
    public DbSet<GalleryImageTranslation> GalleryImageTranslations => Set<GalleryImageTranslation>();
    public DbSet<HomeContactCta> HomeContactCtas => Set<HomeContactCta>();
    public DbSet<HomeContactCtaTranslation> HomeContactCtaTranslations => Set<HomeContactCtaTranslation>();
    public DbSet<HomeContactCtaBenefit> HomeContactCtaBenefits => Set<HomeContactCtaBenefit>();
    public DbSet<HomeContactCtaBenefitTranslation> HomeContactCtaBenefitTranslations => Set<HomeContactCtaBenefitTranslation>();
    public DbSet<HomeStatItem> HomeStatItems => Set<HomeStatItem>();
    public DbSet<HomeStatItemTranslation> HomeStatItemTranslations => Set<HomeStatItemTranslation>();
    public DbSet<LegalPage> LegalPages => Set<LegalPage>();
    public DbSet<LegalPageTranslation> LegalPageTranslations => Set<LegalPageTranslation>();
    public DbSet<LegalPageRevision> LegalPageRevisions => Set<LegalPageRevision>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<IdentityUserRole<Guid>>().ToTable("UserRoles");
        modelBuilder.Entity<IdentityUserClaim<Guid>>().ToTable("UserClaims");
        modelBuilder.Entity<IdentityUserLogin<Guid>>().ToTable("UserLogins");
        modelBuilder.Entity<IdentityRoleClaim<Guid>>().ToTable("RoleClaims");
        modelBuilder.Entity<IdentityUserToken<Guid>>().ToTable("UserTokens");

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(BoothsDbContext).Assembly);
        SearchTextIndex.Configure(modelBuilder, Database.IsSqlServer());
    }

    public override async Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        var entries = ChangeTracker.Entries<AuditableEntity>();
        var utcNow = DateTime.UtcNow;

        foreach (var entry in entries)
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAtUtc = utcNow;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.LastModifiedAtUtc = utcNow;
            }
        }

        var changes = SearchTextIndex.Capture(ChangeTracker);
        if (!changes.HasChanges)
            return await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);

        var index = new SearchTextIndex(this);
        if (!Database.IsRelational())
        {
            SearchTextIndex.InitializeNonRelationalDefaults(ChangeTracker);
            var saved = await base.SaveChangesAsync(true, cancellationToken);
            await index.RefreshAsync(changes, cancellationToken);
            await base.SaveChangesAsync(cancellationToken);
            return saved;
        }

        // Source and index must commit together. Serialize dependency reads with competing writes.
        var strategy = Database.CreateExecutionStrategy();
        var count = await strategy.ExecuteAsync(async token =>
        {
            await using var transaction = Database.CurrentTransaction is null
                ? await Database.BeginTransactionAsync(IsolationLevel.Serializable, token)
                : null;
            var saved = await base.SaveChangesAsync(false, token);
            await index.RefreshAsync(changes, token);
            if (transaction is not null) await transaction.CommitAsync(token);
            return saved;
        }, cancellationToken);

        if (acceptAllChangesOnSuccess) ChangeTracker.AcceptAllChanges();
        return count;
    }

    public Task<int> BackfillSearchTextAsync(CancellationToken cancellationToken = default)
    {
        var strategy = Database.CreateExecutionStrategy();
        return strategy.ExecuteAsync(async token =>
        {
            await using var transaction = await Database.BeginTransactionAsync(IsolationLevel.Serializable, token);
            var updates = await new SearchTextIndex(this).BackfillAsync(token);
            await transaction.CommitAsync(token);
            return updates;
        }, cancellationToken);
    }
}
