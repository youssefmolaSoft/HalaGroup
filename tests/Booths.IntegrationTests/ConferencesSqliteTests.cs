using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Services;
using Booths.Application.Exhibitions.Validators;
using Booths.Application.Sectors.Services;
using Booths.Application.Sectors.Validators;
using Booths.Application.SiteContent.Dtos;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Application.Venues.Services;
using Booths.Application.Venues.Validators;
using Booths.Application.VisitorServices.Dtos;
using Booths.Application.VisitorServices.Services;
using Booths.Application.VisitorServices.Validators;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Repositories;
using Booths.Infrastructure.Services;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Booths.IntegrationTests;

public class ConferencesSqliteTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly BoothsDbContext _context;
    private readonly ExhibitionService _exhibitionService;
    private readonly SectorService _sectorService;
    private readonly VenueService _venueService;
    private readonly VisitorServiceService _visitorServiceService;

    public ConferencesSqliteTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new BoothsDbContext(options);
        _context.Database.EnsureCreated();

        var exhibitionRepo = new ExhibitionRepository(_context);
        var sectorRepo = new SectorRepository(_context);
        var venueRepo = new VenueRepository(_context);
        var visitorServiceRepo = new VisitorServiceRepository(_context);

        _exhibitionService = new ExhibitionService(
            exhibitionRepo,
            visitorServiceRepo,
            new CreateExhibitionRequestValidator(),
            new HtmlSanitizerService(),
            new FakeSiteSettingsService(),
            new NoOpAuditService());

        _sectorService = new SectorService(
            sectorRepo,
            new CreateSectorRequestValidator(),
            new UpdateSectorRequestValidator());
        _venueService = new VenueService(
            venueRepo,
            new CreateVenueRequestValidator(),
            new UpdateVenueRequestValidator());
        _visitorServiceService = new VisitorServiceService(
            visitorServiceRepo,
            new CreateVisitorServiceRequestValidator(),
            new UpdateVisitorServiceRequestValidator(),
            new ReorderVisitorServicesRequestValidator());
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    private async Task<(Guid VenueId, Guid ExpoSectorId, Guid ConfSectorId, Guid EmptySectorId, Guid VisitorServiceId)> SeedSharedEntitiesAsync()
    {
        var venue = new Venue
        {
            Id = Guid.NewGuid(),
            Translations = new List<VenueTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "Istanbul Congress Center", Address = "Harbiye", City = "Istanbul", Country = "Turkey" },
                new() { Id = Guid.NewGuid(), Locale = "ar", Name = "مركز إسطنبول للمؤتمرات", Address = "حربية", City = "إسطنبول", Country = "تركيا" }
            }
        };

        var expoSector = new Sector
        {
            Id = Guid.NewGuid(),
            Translations = new List<SectorTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "Food Expo Sector", Slug = "food-expo" },
                new() { Id = Guid.NewGuid(), Locale = "ar", Name = "قطاع الغذاء", Slug = "food-expo-ar" }
            }
        };

        var confSector = new Sector
        {
            Id = Guid.NewGuid(),
            Translations = new List<SectorTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "FinTech Summit Sector", Slug = "fintech-summit" },
                new() { Id = Guid.NewGuid(), Locale = "ar", Name = "قطاع التقنية المالية", Slug = "fintech-summit-ar" }
            }
        };

        var emptySector = new Sector
        {
            Id = Guid.NewGuid(),
            Translations = new List<SectorTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "Unused Sector", Slug = "unused-sector" }
            }
        };

        var visitorService = new VisitorService
        {
            Id = Guid.NewGuid(),
            Slug = "vip-airport-transfer",
            DisplayOrder = 1,
            IsActive = true,
            Translations = new List<VisitorServiceTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "VIP Airport Transfer" },
                new() { Id = Guid.NewGuid(), Locale = "ar", Name = "نقل مطار لكبار الشخصيات" }
            }
        };

        await _context.Venues.AddAsync(venue);
        await _context.Sectors.AddRangeAsync(expoSector, confSector, emptySector);
        await _context.VisitorServices.AddAsync(visitorService);
        await _context.SaveChangesAsync();

        return (venue.Id, expoSector.Id, confSector.Id, emptySector.Id, visitorService.Id);
    }

    [Fact]
    public async Task ExhibitionEntity_DefaultsTypeToExhibition_WhenOmitted()
    {
        var (venueId, _, _, _, _) = await SeedSharedEntitiesAsync();

        var legacyRow = new Exhibition
        {
            Id = Guid.NewGuid(),
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(7)),
            TimeZoneId = "Europe/Istanbul",
            Status = ExhibitionStatus.Published,
            VenueId = venueId,
            Translations = new List<ExhibitionTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "Default Type Expo", Slug = "default-type-expo" }
            }
        };

        await _context.Exhibitions.AddAsync(legacyRow);
        await _context.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        var loaded = await _context.Exhibitions.AsNoTracking().FirstAsync(e => e.Id == legacyRow.Id);
        loaded.Type.Should().Be(ExhibitionType.Exhibition);
    }

    [Fact]
    public async Task TypeIsolation_ListFeaturedUpcomingFiltersAndWrongTypeSlug_WorkStrictlyPerType()
    {
        var (venueId, expoSectorId, confSectorId, _, _) = await SeedSharedEntitiesAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // 1 Published Featured Exhibition
        var expoId = await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(10),
            EndDate = today.AddDays(12),
            TimeZoneId = "Europe/Istanbul",
            IsFeatured = true,
            VenueId = venueId,
            SectorIds = new List<Guid> { expoSectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض الغذاء العالمي", Slug = "global-food-expo-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "Global Food Expo", Slug = "global-food-expo", ShortDescription = "Food expo" }
            }
        });
        await _exhibitionService.PublishExhibitionAsync(expoId);

        // 2 Published Conferences (one featured upcoming earlier, one later)
        var conf1Id = await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(15),
            EndDate = today.AddDays(16),
            TimeZoneId = "Europe/Istanbul",
            IsFeatured = true,
            VenueId = venueId,
            SectorIds = new List<Guid> { confSectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر إسطنبول للتقنية المالية", Slug = "istanbul-fintech-conf-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "Istanbul FinTech Conf", Slug = "istanbul-fintech-conf", ShortDescription = "FinTech conference" }
            }
        });
        await _exhibitionService.PublishExhibitionAsync(conf1Id);

        var conf2Id = await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(30),
            EndDate = today.AddDays(31),
            TimeZoneId = "Europe/Istanbul",
            IsFeatured = false,
            VenueId = venueId,
            SectorIds = new List<Guid> { confSectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "منتدى التقنية المالية", Slug = "later-fintech-forum-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "Later FinTech Forum", Slug = "later-fintech-forum", ShortDescription = "Later forum" }
            }
        });
        await _exhibitionService.PublishExhibitionAsync(conf2Id);

        // 1 Draft Conference + 1 Archived Conference linked to ExpoSectorId to verify filter counts exclude Draft & Archived
        await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(40),
            EndDate = today.AddDays(41),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            SectorIds = new List<Guid> { expoSectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر مسودة", Slug = "draft-conf-ar" },
                new() { Locale = "en", Name = "Draft Conf", Slug = "draft-conf" }
            }
        });

        var archivedConfId = await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(45),
            EndDate = today.AddDays(46),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            SectorIds = new List<Guid> { expoSectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر مؤرشف", Slug = "archived-conf-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "Archived Conf", Slug = "archived-conf", ShortDescription = "Archived" }
            }
        });
        await _exhibitionService.PublishExhibitionAsync(archivedConfId);
        await _exhibitionService.ArchiveExhibitionAsync(archivedConfId);

        // Public List Isolation + SortDirection
        var defaultList = await _exhibitionService.GetPublicExhibitionsAsync(new ExhibitionFilterParams(), "en");
        defaultList.Items.Should().ContainSingle(i => i.Slug == "global-food-expo" && i.Type == ExhibitionType.Exhibition);

        var confDesc = await _exhibitionService.GetPublicExhibitionsAsync(
            new ExhibitionFilterParams { Type = ExhibitionType.Conference, SortDirection = "desc" }, "en");
        confDesc.TotalCount.Should().Be(2);
        confDesc.Items.Select(x => x.Slug).Should().Equal("later-fintech-forum", "istanbul-fintech-conf");

        var confAsc = await _exhibitionService.GetPublicExhibitionsAsync(
            new ExhibitionFilterParams { Type = ExhibitionType.Conference, SortDirection = "asc" }, "en");
        confAsc.Items.Select(x => x.Slug).Should().Equal("istanbul-fintech-conf", "later-fintech-forum");

        // Featured Isolation
        var featuredExpo = await _exhibitionService.GetFeaturedExhibitionAsync("en", ExhibitionType.Exhibition);
        featuredExpo!.Slug.Should().Be("global-food-expo");

        var featuredConf = await _exhibitionService.GetFeaturedExhibitionAsync("en", ExhibitionType.Conference);
        featuredConf!.Slug.Should().Be("istanbul-fintech-conf");
        featuredConf.Type.Should().Be(ExhibitionType.Conference);

        // Upcoming Isolation
        var upcomingConf = await _exhibitionService.GetUpcomingExhibitionsAsync(10, "en", ExhibitionType.Conference);
        upcomingConf.Should().HaveCount(2);
        upcomingConf.Should().OnlyContain(x => x.Type == ExhibitionType.Conference);

        // Wrong-type slug returns null (HTTP 404)
        (await _exhibitionService.GetPublicExhibitionBySlugAsync("istanbul-fintech-conf", "en", ExhibitionType.Exhibition))
            .Should().BeNull();
        (await _exhibitionService.GetPublicExhibitionBySlugAsync("global-food-expo", "en", ExhibitionType.Conference))
            .Should().BeNull();

        var confDetail = await _exhibitionService.GetPublicExhibitionBySlugAsync("istanbul-fintech-conf", "en", ExhibitionType.Conference);
        confDetail.Should().NotBeNull();
        confDetail!.Type.Should().Be(ExhibitionType.Conference);

        // Filters endpoint: only Published non-archived Conferences, zero-count sectors/emptySector omitted
        var confFilters = await _exhibitionService.GetPublicFiltersAsync("en", ExhibitionType.Conference);
        confFilters.Sectors.Should().ContainSingle();
        confFilters.Sectors[0].Id.Should().Be(confSectorId);
        confFilters.Sectors[0].Count.Should().Be(2);
        confFilters.Cities.Should().ContainSingle(c => c.City == "Istanbul" && c.Count == 2);

        // Sectors with counts + onlyWithEvents
        var confSectorsOnly = await _sectorService.GetSectorsAsync("en", ExhibitionType.Conference, onlyWithEvents: true);
        confSectorsOnly.Should().ContainSingle(s => s.Id == confSectorId && s.EventCount == 2);
    }

    [Fact]
    public async Task SharedEntitiesDeleteProtection_AndSlugUniqueness_AndTypeImmutability_WorkForConferences()
    {
        var (venueId, _, confSectorId, emptySectorId, visitorServiceId) = await SeedSharedEntitiesAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var confId = await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(20),
            EndDate = today.AddDays(22),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            SectorIds = new List<Guid> { confSectorId },
            VisitorServiceIds = new List<Guid> { visitorServiceId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر مشترك", Slug = "shared-guard-conf-ar" },
                new() { Locale = "en", Name = "Shared Guard Conf", Slug = "Shared-Guard-Conf" }
            }
        });

        // Global slug uniqueness across types (creating an Exhibition with same normalized slug fails)
        Func<Task> dupSlugAcrossTypes = () => _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(25),
            EndDate = today.AddDays(27),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض مكرر", Slug = "dup-slug-expo-ar" },
                new() { Locale = "en", Name = "Dup Slug Expo", Slug = "shared-guard-conf" }
            }
        });
        var dupEx = await dupSlugAcrossTypes.Should().ThrowAsync<BusinessRuleException>();
        dupEx.Which.RuleName.Should().Be("DuplicateSlug");

        // Shared entity delete protection when linked ONLY to a Conference
        Func<Task> delSector = () => _sectorService.DeleteSectorAsync(confSectorId);
        (await delSector.Should().ThrowAsync<BusinessRuleException>()).Which.RuleName.Should().Be("SectorLinkedToEvents");

        Func<Task> delVenue = () => _venueService.DeleteVenueAsync(venueId);
        (await delVenue.Should().ThrowAsync<BusinessRuleException>()).Which.RuleName.Should().Be("VenueLinkedToEvents");

        Func<Task> delVs = () => _visitorServiceService.DeleteAsync(visitorServiceId);
        (await delVs.Should().ThrowAsync<BusinessRuleException>()).Which.RuleName.Should().Be("VisitorServiceLinkedToExhibitions");

        // Unused sector can still be deleted freely
        await _sectorService.DeleteSectorAsync(emptySectorId);

        // Type immutability: changing Conference -> Exhibition throws EventTypeImmutable
        Func<Task> changeType = () => _exhibitionService.UpdateExhibitionAsync(confId, new UpdateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(20),
            EndDate = today.AddDays(22),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "تغيير النوع", Slug = "shared-guard-conf-ar" },
                new() { Locale = "en", Name = "Changed", Slug = "shared-guard-conf" }
            }
        });
        (await changeType.Should().ThrowAsync<BusinessRuleException>()).Which.RuleName.Should().Be("EventTypeImmutable");

        // Omitting Type (null) on update preserves Conference without throwing
        var updatedType = await _exhibitionService.UpdateExhibitionAsync(confId, new UpdateExhibitionRequest
        {
            Type = null,
            StartDate = today.AddDays(21),
            EndDate = today.AddDays(23),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر محدث", Slug = "shared-guard-conf-ar" },
                new() { Locale = "en", Name = "Updated Conf Name", Slug = "shared-guard-conf" }
            }
        });
        updatedType.Should().Be(ExhibitionType.Conference);
    }

    [Fact]
    public async Task PublicList_DefaultAscSort_PlacesOngoingAndUpcomingBeforeEndedEvents()
    {
        var (venueId, _, _, _, _) = await SeedSharedEntitiesAsync();
        var today = Exhibition.GetLocalToday("Europe/Istanbul");

        async Task CreatePublishedExpoAsync(string slug, DateOnly start, DateOnly end)
        {
            var id = await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
            {
                Type = ExhibitionType.Exhibition,
                StartDate = start,
                EndDate = end,
                TimeZoneId = "Europe/Istanbul",
                VenueId = venueId,
                Translations = new List<AdminExhibitionTranslationDto>
                {
                    new() { Locale = "ar", Name = $"معرض {slug}", Slug = $"{slug}-ar", ShortDescription = "وصف" },
                    new() { Locale = "en", Name = $"Expo {slug}", Slug = slug, ShortDescription = "Desc" }
                }
            });
            await _exhibitionService.PublishExhibitionAsync(id);
        }

        await CreatePublishedExpoAsync("dubai-ended-old", today.AddDays(-120), today.AddDays(-117));
        await CreatePublishedExpoAsync("dubai-ended-yesterday", today.AddDays(-3), today.AddDays(-1));
        await CreatePublishedExpoAsync("istanbul-ongoing", today.AddDays(-1), today.AddDays(2));
        await CreatePublishedExpoAsync("ankara-upcoming-soon", today.AddDays(10), today.AddDays(13));
        await CreatePublishedExpoAsync("izmir-upcoming-later", today.AddDays(40), today.AddDays(43));

        var ascPage = await _exhibitionService.GetPublicExhibitionsAsync(
            new ExhibitionFilterParams { Type = ExhibitionType.Exhibition, SortDirection = "asc", PageSize = 10 },
            "en");

        ascPage.Items.Select(x => x.Slug).Should().Equal(
            "istanbul-ongoing",
            "ankara-upcoming-soon",
            "izmir-upcoming-later",
            "dubai-ended-yesterday",
            "dubai-ended-old");

        var descPage = await _exhibitionService.GetPublicExhibitionsAsync(
            new ExhibitionFilterParams { Type = ExhibitionType.Exhibition, SortDirection = "desc", PageSize = 10 },
            "en");

        descPage.Items.Select(x => x.Slug).Should().Equal(
            "izmir-upcoming-later",
            "ankara-upcoming-soon",
            "istanbul-ongoing",
            "dubai-ended-yesterday",
            "dubai-ended-old");
    }

    [Fact]
    public async Task HeroExhibition_Selection_IsIndependentOfIsFeatured_AndFallsBackToNearestUpcoming()
    {
        var (venueId, _, _, _, _) = await SeedSharedEntitiesAsync();
        var today = Exhibition.GetLocalToday("Europe/Istanbul");
        var siteContentService = new SiteContentService(_context);

        async Task<Guid> CreateExpoAsync(string slug, DateOnly start, DateOnly end, bool isFeatured, bool publish = true)
        {
            var id = await _exhibitionService.CreateExhibitionAsync(new CreateExhibitionRequest
            {
                Type = ExhibitionType.Exhibition,
                StartDate = start,
                EndDate = end,
                TimeZoneId = "Europe/Istanbul",
                IsFeatured = isFeatured,
                VenueId = venueId,
                Translations = new List<AdminExhibitionTranslationDto>
                {
                    new() { Locale = "ar", Name = $"معرض {slug}", Slug = $"{slug}-ar", ShortDescription = "وصف" },
                    new() { Locale = "en", Name = $"Expo {slug}", Slug = slug, ShortDescription = "Desc" }
                }
            });
            if (publish)
            {
                await _exhibitionService.PublishExhibitionAsync(id);
            }
            return id;
        }

        var nearestNonFeaturedId = await CreateExpoAsync("nearest-non-featured", today.AddDays(5), today.AddDays(8), isFeatured: false);
        var featuredMidId = await CreateExpoAsync("featured-mid", today.AddDays(15), today.AddDays(18), isFeatured: true);
        var chosenLaterNonFeaturedId = await CreateExpoAsync("chosen-hero-later", today.AddDays(30), today.AddDays(33), isFeatured: false);
        var draftId = await CreateExpoAsync("draft-expo", today.AddDays(20), today.AddDays(22), isFeatured: false, publish: false);

        // 1. Default (Auto / null): picks nearest upcoming exhibition regardless of IsFeatured
        var autoHero = await _exhibitionService.GetHeroExhibitionAsync("en");
        autoHero!.Id.Should().Be(nearestNonFeaturedId);

        // Meanwhile GetFeaturedExhibitionAsync still returns the Featured exhibition
        var featured = await _exhibitionService.GetFeaturedExhibitionAsync("en");
        featured!.Id.Should().Be(featuredMidId);

        // 2. Explicitly choose a non-featured later exhibition for Hero
        var defaultHero = await siteContentService.GetAdminHeroAsync();
        defaultHero.AvailableExhibitions.Select(x => x.Id).Should().Equal(
            nearestNonFeaturedId,
            featuredMidId,
            chosenLaterNonFeaturedId);

        await siteContentService.UpdateHeroAsync(new UpdateHeroRequest
        {
            HeroExhibitionId = chosenLaterNonFeaturedId,
            Translations = defaultHero.Translations
        }, "admin@halagroup.com");

        var explicitHero = await _exhibitionService.GetHeroExhibitionAsync("en");
        explicitHero!.Id.Should().Be(chosenLaterNonFeaturedId);

        // 3. Rejects Draft exhibition as Hero
        var assignDraft = () => siteContentService.UpdateHeroAsync(new UpdateHeroRequest
        {
            HeroExhibitionId = draftId,
            Translations = defaultHero.Translations
        }, "admin@halagroup.com");
        (await assignDraft.Should().ThrowAsync<BusinessRuleException>())
            .Which.RuleName.Should().Be("InvalidHeroExhibition");
    }

    private sealed class FakeSiteSettingsService : ISiteSettingsService
    {
        public Task<PublicSiteSettingsDto> GetPublicAsync(string locale, CancellationToken cancellationToken = default)
            => throw new NotImplementedException();

        public Task<AdminSiteSettingsDto> GetAdminAsync(CancellationToken cancellationToken = default)
            => throw new NotImplementedException();

        public Task<AdminSiteSettingsDto> UpdateAsync(UpdateSiteSettingsRequest request, string? ifMatchHeader, Guid? adminUserId, string? adminEmail, string ipAddress, string userAgent, CancellationToken cancellationToken = default)
            => throw new NotImplementedException();

        public Task<string?> GetEffectiveWhatsAppNumberAsync(string? exhibitionWhatsAppOverride = null, CancellationToken cancellationToken = default)
            => Task.FromResult(exhibitionWhatsAppOverride);
    }

    private sealed class NoOpAuditService : ISecurityAuditService
    {
        public Task LogAsync(SecurityEventType eventType, Guid? userId, string? userEmail, string ipAddress, string userAgent, string? details = null, CancellationToken cancellationToken = default)
            => Task.CompletedTask;
    }
}
