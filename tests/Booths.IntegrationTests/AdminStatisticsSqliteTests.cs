using System.Diagnostics;
using System.Security.Claims;
using Booths.Application.Auth.Constants;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Services;
using Booths.Application.Exhibitions.Validators;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Application.Statistics.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Entities.Identity;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Data.Seed;
using Booths.Infrastructure.Repositories;
using Booths.Infrastructure.Services;
using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit.Abstractions;

namespace Booths.IntegrationTests;

public class AdminStatisticsSqliteTests : IDisposable
{
    private readonly ITestOutputHelper _output;
    private readonly SqliteConnection _connection;
    private readonly BoothsDbContext _context;
    private readonly IMemoryCache _memoryCache;
    private readonly InMemoryStatsCache _statsCache;

    public AdminStatisticsSqliteTests(ITestOutputHelper output)
    {
        _output = output;
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new BoothsDbContext(options);
        _context.Database.EnsureCreated();

        _memoryCache = new MemoryCache(new MemoryCacheOptions());
        _statsCache = new InMemoryStatsCache(_memoryCache);
    }

    public void Dispose()
    {
        _memoryCache.Dispose();
        _context.Dispose();
        _connection.Dispose();
    }

    private AdminStatisticsService CreateStatsService(DateTime utcNow) =>
        new(_context, _statsCache, new FixedTimeProvider(utcNow));

    private ExhibitionService CreateExhibitionService() =>
        new(
            new ExhibitionRepository(_context),
            new VisitorServiceRepository(_context),
            new CreateExhibitionRequestValidator(),
            new HtmlSanitizerService(),
            new StubSiteSettingsService(),
            new StubAuditService());

    private async Task<(Guid VenueId, Guid SectorId)> SeedBasicVenueAndSectorAsync(string city = "Istanbul", string country = "Turkey")
    {
        var venueId = Guid.NewGuid();
        var sectorId = Guid.NewGuid();

        await _context.Venues.AddAsync(new Venue
        {
            Id = venueId,
            Translations = new List<VenueTranslation>
            {
                new() { Id = Guid.NewGuid(), VenueId = venueId, Locale = "ar", Name = $"قاعة {city}", Address = "العنوان", City = city, Country = country },
                new() { Id = Guid.NewGuid(), VenueId = venueId, Locale = "en", Name = $"{city} Center", Address = "Addr", City = city, Country = country },
                new() { Id = Guid.NewGuid(), VenueId = venueId, Locale = "tr", Name = $"{city} Merkezi", Address = "Adres", City = city, Country = country }
            }
        });

        await _context.Sectors.AddAsync(new Sector
        {
            Id = sectorId,
            Translations = new List<SectorTranslation>
            {
                new() { Id = Guid.NewGuid(), SectorId = sectorId, Locale = "ar", Name = $"قطاع {sectorId.ToString()[..4]}", Slug = $"s-ar-{sectorId:N}" },
                new() { Id = Guid.NewGuid(), SectorId = sectorId, Locale = "en", Name = $"Sector {sectorId.ToString()[..4]}", Slug = $"s-en-{sectorId:N}" },
                new() { Id = Guid.NewGuid(), SectorId = sectorId, Locale = "tr", Name = $"Sektor {sectorId.ToString()[..4]}", Slug = $"s-tr-{sectorId:N}" }
            }
        });

        await _context.SaveChangesAsync();
        return (venueId, sectorId);
    }

    private static Exhibition BuildEvent(
        Guid venueId,
        Guid? sectorId,
        ExhibitionType type,
        ExhibitionStatus status,
        DateOnly start,
        DateOnly end,
        string tz = "Europe/Istanbul",
        string? cover = "/uploads/cover.webp",
        string? waOverride = null,
        params string[] locales)
    {
        var id = Guid.NewGuid();
        var effectiveLocales = locales.Length > 0 ? locales : new[] { "ar", "en", "tr" };
        var evt = new Exhibition
        {
            Id = id,
            Type = type,
            Status = status,
            StartDate = start,
            EndDate = end,
            TimeZoneId = tz,
            VenueId = venueId,
            CoverImageUrl = cover,
            RegistrationWhatsAppNumber = waOverride,
            Translations = effectiveLocales.Select(loc => new ExhibitionTranslation
            {
                Id = Guid.NewGuid(),
                ExhibitionId = id,
                Locale = loc,
                Name = $"Event-{loc}-{id.ToString()[..6]}",
                Slug = $"slug-{loc}-{id:N}",
                ShortDescription = "Short desc"
            }).ToList(),
            ExhibitionSectors = sectorId.HasValue
                ? new List<ExhibitionSector> { new() { ExhibitionId = id, SectorId = sectorId.Value } }
                : new List<ExhibitionSector>()
        };
        return evt;
    }

    [Fact]
    public async Task Overview_CountsPerStatusAndType_MatchPublicCounts()
    {
        // Current date fixed at 2026-06-15 12:00 UTC
        var nowUtc = new DateTime(2026, 6, 15, 12, 0, 0, DateTimeKind.Utc);
        var (venueId, sectorId) = await SeedBasicVenueAndSectorAsync();

        await _context.Exhibitions.AddRangeAsync(
            // Exhibitions
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 7, 10), new(2026, 7, 12)), // Upcoming (soonest)
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 8, 1), new(2026, 8, 3)),   // Upcoming
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 6, 14), new(2026, 6, 16)), // Ongoing
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 2, 1), new(2026, 2, 4)),   // Past in 2026
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2025, 11, 1), new(2025, 11, 3)), // Past in 2025
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Draft, new(2026, 9, 1), new(2026, 9, 3)),
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Archived, new(2026, 1, 1), new(2026, 1, 3)),
            // Conferences
            BuildEvent(venueId, sectorId, ExhibitionType.Conference, ExhibitionStatus.Published, new(2026, 7, 20), new(2026, 7, 21)), // Upcoming
            BuildEvent(venueId, sectorId, ExhibitionType.Conference, ExhibitionStatus.Published, new(2026, 6, 15), new(2026, 6, 15)), // Ongoing
            BuildEvent(venueId, sectorId, ExhibitionType.Conference, ExhibitionStatus.Published, new(2026, 3, 10), new(2026, 3, 12)), // Past in 2026
            BuildEvent(venueId, sectorId, ExhibitionType.Conference, ExhibitionStatus.Draft, new(2026, 10, 1), new(2026, 10, 2))
        );
        await _context.SaveChangesAsync();

        var statsService = CreateStatsService(nowUtc);
        var overview = await statsService.GetOverviewAsync(2026, null, "ar", includeAuditLog: false);

        // Verify KPI status breakdown
        overview.Kpis.Exhibitions.Total.Should().Be(7);
        overview.Kpis.Exhibitions.Published.Should().Be(5);
        overview.Kpis.Exhibitions.Draft.Should().Be(1);
        overview.Kpis.Exhibitions.Archived.Should().Be(1);
        overview.Kpis.Exhibitions.Upcoming.Should().Be(2);
        overview.Kpis.Exhibitions.Ongoing.Should().Be(1);
        overview.Kpis.Exhibitions.CompletedSelectedYear.Should().Be(1);

        overview.Kpis.Conferences.Total.Should().Be(4);
        overview.Kpis.Conferences.Published.Should().Be(3);
        overview.Kpis.Conferences.Draft.Should().Be(1);
        overview.Kpis.Conferences.Archived.Should().Be(0);
        overview.Kpis.Conferences.Upcoming.Should().Be(1);
        overview.Kpis.Conferences.Ongoing.Should().Be(1);
        overview.Kpis.Conferences.CompletedSelectedYear.Should().Be(1);

        // Next event should be the soonest upcoming published event (July 10 Exhibition, 25 days remaining)
        overview.Kpis.NextEvent.Should().NotBeNull();
        overview.Kpis.NextEvent!.StartDate.Should().Be(new DateOnly(2026, 7, 10));
        overview.Kpis.NextEvent.DaysRemaining.Should().Be(25);
        overview.Kpis.NextEvent.EditUrl.Should().StartWith("/admin/exhibitions/");

        // Assert exact equality with Public list service counts (note ExhibitionService uses DateTime.UtcNow, which is 2026 in real clock too?
        // Here let's compare with Exhibition.CalculateTemporalStatus at nowUtc AND verify public repository logic matches)
        var exhibitionService = CreateExhibitionService();
        // Verify public list counts when evaluated at the same reference date (2026-06-15) via domain logic + repository query
        var allPublished = await _context.Exhibitions.AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published)
            .ToListAsync();

        var publicUpcomingEx = allPublished.Count(e => e.Type == ExhibitionType.Exhibition && e.CalculateTemporalStatus(nowUtc) == TemporalStatus.Upcoming);
        var publicOngoingEx = allPublished.Count(e => e.Type == ExhibitionType.Exhibition && e.CalculateTemporalStatus(nowUtc) == TemporalStatus.Ongoing);
        var publicUpcomingConf = allPublished.Count(e => e.Type == ExhibitionType.Conference && e.CalculateTemporalStatus(nowUtc) == TemporalStatus.Upcoming);
        var publicOngoingConf = allPublished.Count(e => e.Type == ExhibitionType.Conference && e.CalculateTemporalStatus(nowUtc) == TemporalStatus.Ongoing);

        overview.Kpis.Exhibitions.Upcoming.Should().Be(publicUpcomingEx);
        overview.Kpis.Exhibitions.Ongoing.Should().Be(publicOngoingEx);
        overview.Kpis.Conferences.Upcoming.Should().Be(publicUpcomingConf);
        overview.Kpis.Conferences.Ongoing.Should().Be(publicOngoingConf);

        // Also test public service directly against real DateTime.UtcNow with a fresh cache and upcoming/ongoing events
        var realNow = DateTime.UtcNow;
        var realToday = DateOnly.FromDateTime(realNow);
        await _context.Exhibitions.AddRangeAsync(
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, realToday.AddDays(5), realToday.AddDays(7)),
            BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, realToday, realToday.AddDays(1)));
        await _context.SaveChangesAsync();

        using var freshMem = new MemoryCache(new MemoryCacheOptions());
        var realStatsService = new AdminStatisticsService(_context, new InMemoryStatsCache(freshMem), new FixedTimeProvider(realNow));
        var realOverview = await realStatsService.GetOverviewAsync(realNow.Year, null, "ar", false);
        var pubUpcomingPage = await exhibitionService.GetPublicExhibitionsAsync(
            new ExhibitionFilterParams { Type = ExhibitionType.Exhibition, TemporalStatus = TemporalStatus.Upcoming, PageSize = 50 }, "ar");
        var pubOngoingPage = await exhibitionService.GetPublicExhibitionsAsync(
            new ExhibitionFilterParams { Type = ExhibitionType.Exhibition, TemporalStatus = TemporalStatus.Ongoing, PageSize = 50 }, "ar");

        realOverview.Kpis.Exhibitions.Upcoming.Should().Be(pubUpcomingPage.TotalCount);
        realOverview.Kpis.Exhibitions.Ongoing.Should().Be(pubOngoingPage.TotalCount);
        pubUpcomingPage.TotalCount.Should().BeGreaterThan(0);
        pubOngoingPage.TotalCount.Should().BeGreaterThan(0);
    }

    [Fact]
    public async Task Overview_YearBoundaryAndTimezoneEdgeCases_FollowTimeZoneAndEndDateYear()
    {
        // 2026-12-31 22:30 UTC:
        // - In Asia/Tokyo (UTC+9): 2027-01-01 07:30 -> 2027!
        // - In America/New_York (UTC-5): 2026-12-31 17:30 -> still 2026!
        var boundaryUtc = new DateTime(2026, 12, 31, 22, 30, 0, DateTimeKind.Utc);
        var (venueId, sectorId) = await SeedBasicVenueAndSectorAsync();

        // 1. Ends 2026-12-31 in Tokyo -> ALREADY Past (completed in 2026!)
        var tokyoEnded2026 = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published,
            new(2026, 12, 29), new(2026, 12, 31), tz: "Asia/Tokyo");

        // 2. Ends 2026-12-31 in New York -> STILL Ongoing at 22:30 UTC!
        var nyStillOngoing = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published,
            new(2026, 12, 29), new(2026, 12, 31), tz: "America/New_York");

        // 3. Starts 2027-01-01 in Tokyo -> ALREADY Ongoing at 22:30 UTC!
        var tokyoStarted2027 = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published,
            new(2027, 1, 1), new(2027, 1, 3), tz: "Asia/Tokyo");

        // 4. Starts 2027-01-01 in New York -> STILL Upcoming (1 day remaining from NY 2026-12-31)!
        var nyUpcoming2027 = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published,
            new(2027, 1, 1), new(2027, 1, 3), tz: "America/New_York");

        await _context.Exhibitions.AddRangeAsync(tokyoEnded2026, nyStillOngoing, tokyoStarted2027, nyUpcoming2027);
        await _context.SaveChangesAsync();

        var statsService = CreateStatsService(boundaryUtc);

        var stats2026 = await statsService.GetOverviewAsync(2026, ExhibitionType.Exhibition, "en", false);
        stats2026.Kpis.Exhibitions.Upcoming.Should().Be(1); // nyUpcoming2027
        stats2026.Kpis.Exhibitions.Ongoing.Should().Be(2);  // nyStillOngoing + tokyoStarted2027
        stats2026.Kpis.Exhibitions.CompletedSelectedYear.Should().Be(1); // tokyoEnded2026
        stats2026.Kpis.NextEvent.Should().NotBeNull();
        stats2026.Kpis.NextEvent!.Id.Should().Be(nyUpcoming2027.Id);
        stats2026.Kpis.NextEvent.DaysRemaining.Should().Be(1);

        // Selecting a different year (2025 or 2027) MUST NOT change Upcoming / Ongoing, ONLY CompletedSelectedYear & charts
        var stats2027 = await statsService.GetOverviewAsync(2027, ExhibitionType.Exhibition, "en", false);
        stats2027.Kpis.Exhibitions.Upcoming.Should().Be(1);
        stats2027.Kpis.Exhibitions.Ongoing.Should().Be(2);
        stats2027.Kpis.Exhibitions.CompletedSelectedYear.Should().Be(0);
        stats2027.Charts.StatusDistribution.Upcoming.Should().Be(1);
        stats2027.Charts.StatusDistribution.Ongoing.Should().Be(2);
        stats2027.Charts.StatusDistribution.CompletedSelectedYear.Should().Be(0);

        // Now advance clock to 2027-01-05 12:00 UTC -> a cross-year event (2026-12-28 .. 2027-01-03) completed in 2027, NOT 2026!
        var jan5Utc = new DateTime(2027, 1, 5, 12, 0, 0, DateTimeKind.Utc);
        var crossYear = BuildEvent(venueId, sectorId, ExhibitionType.Conference, ExhibitionStatus.Published,
            new(2026, 12, 28), new(2027, 1, 3), tz: "Europe/Istanbul");
        await _context.Exhibitions.AddAsync(crossYear);
        await _context.SaveChangesAsync();

        var afterJan5Stats2026 = await CreateStatsService(jan5Utc).GetOverviewAsync(2026, ExhibitionType.Conference, "en", false);
        var afterJan5Stats2027 = await CreateStatsService(jan5Utc).GetOverviewAsync(2027, ExhibitionType.Conference, "en", false);

        afterJan5Stats2026.Kpis.Conferences.CompletedSelectedYear.Should().Be(0);
        afterJan5Stats2027.Kpis.Conferences.CompletedSelectedYear.Should().Be(1);
    }

    [Fact]
    public async Task Overview_Charts_ExcludeDraftAndArchived_AndGroupTop8PlusOther()
    {
        var nowUtc = new DateTime(2026, 6, 15, 12, 0, 0, DateTimeKind.Utc);

        var sectorIds = new List<Guid>();
        var venueIds = new List<Guid>();

        for (var i = 1; i <= 10; i++)
        {
            var sid = Guid.NewGuid();
            sectorIds.Add(sid);
            await _context.Sectors.AddAsync(new Sector
            {
                Id = sid,
                Translations = new List<SectorTranslation>
                {
                    new() { Id = Guid.NewGuid(), SectorId = sid, Locale = "en", Name = $"Sector-{i:D2}", Slug = $"sec-{i}" },
                    new() { Id = Guid.NewGuid(), SectorId = sid, Locale = "ar", Name = $"قطاع-{i:D2}", Slug = $"sec-ar-{i}" }
                }
            });

            var vid = Guid.NewGuid();
            venueIds.Add(vid);
            await _context.Venues.AddAsync(new Venue
            {
                Id = vid,
                Translations = new List<VenueTranslation>
                {
                    new() { Id = Guid.NewGuid(), VenueId = vid, Locale = "en", Name = $"Venue-{i:D2}", Address = "Addr", City = $"City-{i:D2}", Country = "Country" },
                    new() { Id = Guid.NewGuid(), VenueId = vid, Locale = "ar", Name = $"قاعة-{i:D2}", Address = "عنوان", City = $"مدينة-{i:D2}", Country = "دولة" }
                }
            });
        }

        // Extra venue in City-01 to verify city/country merging across different venues
        var secondVenueCity1 = Guid.NewGuid();
        await _context.Venues.AddAsync(new Venue
        {
            Id = secondVenueCity1,
            Translations = new List<VenueTranslation>
            {
                new() { Id = Guid.NewGuid(), VenueId = secondVenueCity1, Locale = "en", Name = "Venue-City01-B", Address = "Addr", City = "City-01", Country = "Country" },
                new() { Id = Guid.NewGuid(), VenueId = secondVenueCity1, Locale = "ar", Name = "قاعة-أخرى-01", Address = "عنوان", City = "مدينة-01", Country = "دولة" }
            }
        });

        await _context.SaveChangesAsync();

        // Create Published events: index i gets (12 - i) events so City-01..City-08 / Sector-01..Sector-08 are top 8, and 09+10 go to "Other"
        for (var i = 0; i < 10; i++)
        {
            var count = 11 - i; // 11, 10, 9, 8, 7, 6, 5, 4, 3, 2
            for (var c = 0; c < count; c++)
            {
                var vid = (i == 0 && c == 0) ? secondVenueCity1 : venueIds[i];
                var evt = BuildEvent(
                    vid,
                    sectorIds[i],
                    c % 2 == 0 ? ExhibitionType.Exhibition : ExhibitionType.Conference,
                    ExhibitionStatus.Published,
                    new DateOnly(2026, (i % 12) + 1, 10),
                    new DateOnly(2026, (i % 12) + 1, 12));
                await _context.Exhibitions.AddAsync(evt);
            }
        }

        // Add Draft & Archived events in 2026 -> MUST BE EXCLUDED from all charts
        await _context.Exhibitions.AddAsync(BuildEvent(venueIds[9], sectorIds[9], ExhibitionType.Exhibition, ExhibitionStatus.Draft, new(2026, 4, 5), new(2026, 4, 7)));
        await _context.Exhibitions.AddAsync(BuildEvent(venueIds[9], sectorIds[9], ExhibitionType.Conference, ExhibitionStatus.Archived, new(2026, 4, 5), new(2026, 4, 7)));
        await _context.SaveChangesAsync();

        var overview = await CreateStatsService(nowUtc).GetOverviewAsync(2026, null, "en", false);

        // Total published events = 11+10+9+8+7+6+5+4+3+2 = 65 (Draft & Archived excluded)
        overview.Charts.MonthlyEvents.Sum(m => m.TotalCount).Should().Be(65);

        // Sectors: 8 items + 1 "Other" (3 + 2 = 5)
        overview.Charts.BySector.Should().HaveCount(9);
        overview.Charts.BySector[0].Label.Should().Be("Sector-01");
        overview.Charts.BySector[0].Count.Should().Be(11);
        overview.Charts.BySector[8].IsOther.Should().BeTrue();
        overview.Charts.BySector[8].Label.Should().Be("Other");
        overview.Charts.BySector[8].Count.Should().Be(5);

        // Locations: 8 items + 1 "Other" (3 + 2 = 5), and City-01 merged both venues -> 11
        overview.Charts.ByLocation.Should().HaveCount(9);
        overview.Charts.ByLocation[0].City.Should().Be("City-01");
        overview.Charts.ByLocation[0].Count.Should().Be(11);
        overview.Charts.ByLocation[8].IsOther.Should().BeTrue();
        overview.Charts.ByLocation[8].Count.Should().Be(5);
    }

    [Fact]
    public async Task Overview_NeedsAttentionRules_CoverPositiveAndNegativeCases()
    {
        var nowUtc = new DateTime(2026, 6, 10, 12, 0, 0, DateTimeKind.Utc);
        var (venueId, sectorId) = await SeedBasicVenueAndSectorAsync();

        // --- Rule 1: Draft starting in next 30 days ---
        var draftIn5Days = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Draft, new(2026, 6, 15), new(2026, 6, 17)); // +
        var draftIn35Days = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Draft, new(2026, 7, 15), new(2026, 7, 17)); // -
        var publishedIn5Days = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 6, 15), new(2026, 6, 17)); // -
        var draftYesterday = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Draft, new(2026, 6, 9), new(2026, 6, 10)); // -

        // --- Rule 2: Incomplete events (non-archived) ---
        var missingCover = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Draft, new(2026, 9, 1), new(2026, 9, 3), cover: null); // +
        var missingSector = BuildEvent(venueId, null, ExhibitionType.Conference, ExhibitionStatus.Draft, new(2026, 9, 5), new(2026, 9, 6)); // +
        var missingEnTr = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 9, 10), new(2026, 9, 12), locales: new[] { "ar" }); // +
        var missingAr = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Draft, new(2026, 9, 15), new(2026, 9, 17), locales: new[] { "en", "tr" }); // + (RequiredLocaleMissing)
        var archivedIncomplete = BuildEvent(venueId, null, ExhibitionType.Exhibition, ExhibitionStatus.Archived, new(2026, 9, 20), new(2026, 9, 21), cover: null, locales: new[] { "en" }); // -

        // --- Rule 3: Upcoming published with no resolved WhatsApp ---
        // Note: SiteSettings seeded with WhatsAppNumber = null by migration seed!
        var upcomingWithOverride = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 8, 1), new(2026, 8, 3), waOverride: "905551112233"); // -
        var pastWithoutOverride = BuildEvent(venueId, sectorId, ExhibitionType.Exhibition, ExhibitionStatus.Published, new(2026, 5, 1), new(2026, 5, 3), waOverride: null); // -

        await _context.Exhibitions.AddRangeAsync(
            draftIn5Days, draftIn35Days, publishedIn5Days, draftYesterday,
            missingCover, missingSector, missingEnTr, missingAr, archivedIncomplete,
            upcomingWithOverride, pastWithoutOverride);

        // --- Rule 4: Empty visible content ---
        // Visible HomeSectionSettings (Services, Testimonials, Gallery, Stats) are seeded IsVisible = true;
        // Hide Gallery so it tests negative case for hidden empty section!
        var gallerySec = await _context.HomeSectionSettings.FirstAsync(s => s.SectionKey == HomeSectionKey.Gallery);
        gallerySec.IsVisible = false;

        // Seeded ServicePages: Service2,3,4 are IsPublished = true & ShowOnHome = true -> so Services section is NOT empty,
        // BUT Service2,3,4 have NO Description/Intro, NO Benefits, NO Exhibitions -> so Service2,3,4 show up as published empty service pages!
        // Make Service2 have Intro so it's NOT empty (negative case for ServicePage!)
        var sp2 = await _context.ServicePages.Include(s => s.Translations).FirstAsync(s => s.Slug == "booth-design");
        sp2.Translations.First(t => t.Locale == "ar").Intro = "نص تعريفي حقيقي للخدمة";

        // Unpublished empty service page -> negative case
        var unpublishedEmptySp = new ServicePage
        {
            Id = Guid.NewGuid(),
            Slug = "unpublished-empty",
            IconKey = "briefcase",
            IsPublished = false,
            Translations = new List<ServicePageTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "ar", Title = "غير منشورة" }
            }
        };
        await _context.ServicePages.AddAsync(unpublishedEmptySp);

        // Testimonials: section is visible with 0 active -> positive! Plus add an active testimonial with empty quote -> positive!
        // And verify an active testimonial with valid quote is NOT flagged as empty testimonial.
        var emptyActiveTestimonial = new Testimonial
        {
            Id = Guid.NewGuid(),
            AuthorName = "Empty Author",
            IsActive = true,
            SortOrder = 0,
            Translations = new List<TestimonialTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "ar", Quote = "   " }
            }
        };
        await _context.Testimonials.AddAsync(emptyActiveTestimonial);

        // Clear seeded HomeStatItems so visible Stats section is empty -> positive!
        var seededStats = await _context.HomeStatItems.ToListAsync();
        _context.HomeStatItems.RemoveRange(seededStats);

        // Clear seeded HomeContactCta benefits so visible CTA is flagged -> positive!
        var ctaBenefits = await _context.HomeContactCtaBenefits.ToListAsync();
        _context.HomeContactCtaBenefits.RemoveRange(ctaBenefits);

        await _context.SaveChangesAsync();

        var overview = await CreateStatsService(nowUtc).GetOverviewAsync(2026, null, "ar", false);

        var draftRule = overview.NeedsAttention.Rules.First(r => r.RuleKey == "draft_starting_soon");
        draftRule.Items.Select(i => i.Id).Should().BeEquivalentTo(new[] { draftIn5Days.Id });

        var incompleteRule = overview.NeedsAttention.Rules.First(r => r.RuleKey == "incomplete_event");
        incompleteRule.Items.Select(i => i.Id).Should().Contain(new[] { missingCover.Id, missingSector.Id, missingEnTr.Id, missingAr.Id });
        incompleteRule.Items.Select(i => i.Id).Should().NotContain(new[] { archivedIncomplete.Id, upcomingWithOverride.Id });
        var arMissingItem = incompleteRule.Items.First(i => i.Id == missingAr.Id);
        arMissingItem.RequiredLocaleMissing.Should().BeTrue();
        arMissingItem.MissingLocales.Should().Contain("ar");
        var enTrMissingItem = incompleteRule.Items.First(i => i.Id == missingEnTr.Id);
        enTrMissingItem.RequiredLocaleMissing.Should().BeFalse();
        enTrMissingItem.MissingLocales.Should().BeEquivalentTo(new[] { "en", "tr" });

        var waRule = overview.NeedsAttention.Rules.First(r => r.RuleKey == "missing_whatsapp");
        waRule.Items.Select(i => i.Id).Should().Contain(new[] { publishedIn5Days.Id, missingEnTr.Id });
        waRule.Items.Select(i => i.Id).Should().NotContain(new[] { upcomingWithOverride.Id, pastWithoutOverride.Id, draftIn5Days.Id });

        var emptyRule = overview.NeedsAttention.Rules.First(r => r.RuleKey == "empty_visible_content");
        emptyRule.Items.Should().Contain(i => i.DetailCode == "home_section_empty:stats");
        emptyRule.Items.Should().NotContain(i => i.DetailCode == "home_section_empty:gallery"); // hidden!
        emptyRule.Items.Should().NotContain(i => i.DetailCode == "home_section_empty:services"); // has published ShowOnHome pages!
        emptyRule.Items.Should().Contain(i => i.DetailCode == "cta_empty_benefits");
        emptyRule.Items.Should().Contain(i => i.Id == emptyActiveTestimonial.Id && i.DetailCode == "testimonial_empty_quote");
        emptyRule.Items.Should().NotContain(i => i.Id == sp2.Id); // sp2 has Intro!
        emptyRule.Items.Should().NotContain(i => i.Id == unpublishedEmptySp.Id); // unpublished!

        // Now set SiteSettings.WhatsAppNumber globally -> missing_whatsapp becomes 0!
        var settings = await _context.SiteSettings.FirstAsync();
        settings.WhatsAppNumber = "905559998877";
        await _context.SaveChangesAsync();

        _statsCache.InvalidateTags(StatsCacheTags.SiteSettings);
        var updatedOverview = await CreateStatsService(nowUtc).GetOverviewAsync(2026, null, "ar", false);
        updatedOverview.NeedsAttention.Rules.First(r => r.RuleKey == "missing_whatsapp").Count.Should().Be(0);
    }

    [Fact]
    public async Task SeedIdentityAsync_AddsStatisticsReadClaim_ToExistingPersistedRoles()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDbContext<BoothsDbContext>(o => o.UseSqlite(_connection));
        services.AddIdentity<ApplicationUser, ApplicationRole>()
            .AddEntityFrameworkStores<BoothsDbContext>()
            .AddDefaultTokenProviders();

        using var provider = services.BuildServiceProvider();
        using var scope = provider.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<ApplicationRole>>();

        // Pre-create roles WITHOUT Statistics.Read claim (simulating existing DB before this feature)
        foreach (var roleName in AppRoles.AllRoles)
        {
            var r = new ApplicationRole(roleName);
            await roleManager.CreateAsync(r);
            await roleManager.AddClaimAsync(r, new Claim("permission", Permissions.Exhibitions.Read));
        }

        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();

        // Act: run seeder twice (must add claim and be idempotent)
        await DbInitializer.SeedIdentityAsync(scope.ServiceProvider, config);
        await DbInitializer.SeedIdentityAsync(scope.ServiceProvider, config);

        // Assert
        foreach (var roleName in AppRoles.AllRoles)
        {
            var role = await roleManager.FindByNameAsync(roleName);
            role.Should().NotBeNull();
            var claims = await roleManager.GetClaimsAsync(role!);
            claims.Count(c => c.Type == "permission" && c.Value == Permissions.Statistics.Read)
                .Should().Be(1, $"role {roleName} should have exactly one persisted Statistics.Read claim");
        }
    }

    [Fact]
    public async Task Diagnostics_CaptureActualQueryPlansAndTimings_OnSqlite()
    {
        var (venueId, sectorId) = await SeedBasicVenueAndSectorAsync();
        var batch = Enumerable.Range(0, 50).Select(i => BuildEvent(
            venueId, sectorId,
            i % 2 == 0 ? ExhibitionType.Exhibition : ExhibitionType.Conference,
            i % 3 == 0 ? ExhibitionStatus.Draft : ExhibitionStatus.Published,
            new DateOnly(2026, (i % 12) + 1, 10),
            new DateOnly(2026, (i % 12) + 1, 12)));
        await _context.Exhibitions.AddRangeAsync(batch);
        await _context.SaveChangesAsync();

        var queries = new (string Name, string Sql)[]
        {
            ("KPI_GroupByTypeStatus", "EXPLAIN QUERY PLAN SELECT Type, Status, COUNT(*) FROM Exhibitions GROUP BY Type, Status"),
            ("Monthly_PublishedYear", "EXPLAIN QUERY PLAN SELECT StartDate, Type FROM Exhibitions WHERE Status = 1 AND StartDate >= '2026-01-01' AND StartDate <= '2026-12-31'"),
            ("Draft_Next30Days", "EXPLAIN QUERY PLAN SELECT Id, Type, StartDate, TimeZoneId FROM Exhibitions WHERE Status = 0 AND StartDate >= '2026-06-09' AND StartDate <= '2026-07-11'"),
            ("Sector_Breakdown", "EXPLAIN QUERY PLAN SELECT es.SectorId, COUNT(*) FROM ExhibitionSectors es INNER JOIN Exhibitions e ON es.ExhibitionId = e.Id WHERE e.Status = 1 AND e.StartDate >= '2026-01-01' AND e.StartDate <= '2026-12-31' GROUP BY es.SectorId"),
            ("Recent_AuditLogs", "EXPLAIN QUERY PLAN SELECT Id, UserId, UserEmail, EventType, Details, TimestampUtc FROM SecurityAuditLogs ORDER BY TimestampUtc DESC LIMIT 10")
        };

        var plans = new List<string>();
        foreach (var (name, sql) in queries)
        {
            await using var cmd = _connection.CreateCommand();
            cmd.CommandText = sql;
            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var line = $"{name}: {reader.GetString(3)}";
                plans.Add(line);
                _output.WriteLine(line);
            }
        }

        plans.Should().NotBeEmpty();
        // Audit log ORDER BY TimestampUtc DESC LIMIT 10 must use IX_SecurityAuditLogs_TimestampUtc without temp B-tree sort
        plans.Should().Contain(p => p.Contains("Recent_AuditLogs") && p.Contains("IX_SecurityAuditLogs_TimestampUtc"));

        var sw = Stopwatch.StartNew();
        var overview = await CreateStatsService(new DateTime(2026, 6, 10, 12, 0, 0, DateTimeKind.Utc))
            .GetOverviewAsync(2026, null, "ar", includeAuditLog: true);
        sw.Stop();
        _output.WriteLine($"GetOverviewAsync elapsed: {sw.ElapsedMilliseconds} ms");

        overview.Kpis.Exhibitions.Total.Should().Be(25);
        overview.Kpis.Conferences.Total.Should().Be(25);
        sw.ElapsedMilliseconds.Should().BeLessThan(5000);
    }

    private sealed class FixedTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _utcNow;
        public FixedTimeProvider(DateTime utcNow) => _utcNow = new DateTimeOffset(DateTime.SpecifyKind(utcNow, DateTimeKind.Utc));
        public override DateTimeOffset GetUtcNow() => _utcNow;
    }

    private sealed class StubSiteSettingsService : ISiteSettingsService
    {
        public Task<PublicSiteSettingsDto> GetPublicAsync(string locale, CancellationToken cancellationToken = default)
            => Task.FromResult(new PublicSiteSettingsDto());
        public Task<AdminSiteSettingsDto> GetAdminAsync(CancellationToken cancellationToken = default)
            => Task.FromResult(new AdminSiteSettingsDto());
        public Task<AdminSiteSettingsDto> UpdateAsync(UpdateSiteSettingsRequest request, string? ifMatchHeader, Guid? adminUserId, string? adminEmail, string ipAddress, string userAgent, CancellationToken cancellationToken = default)
            => Task.FromResult(new AdminSiteSettingsDto());
        public Task<string?> GetEffectiveWhatsAppNumberAsync(string? perExhibitionOverride, CancellationToken cancellationToken = default)
            => Task.FromResult(perExhibitionOverride);
    }

    private sealed class StubAuditService : ISecurityAuditService
    {
        public Task LogAsync(SecurityEventType eventType, Guid? userId, string? userEmail, string ipAddress, string userAgent, string? details = null, CancellationToken cancellationToken = default)
            => Task.CompletedTask;
    }
}
