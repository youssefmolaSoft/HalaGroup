using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Booths.IntegrationTests;

public sealed class UpcomingEventsApiSqliteTests : IDisposable
{
    private static readonly DateOnly UtcDate = new(2030, 3, 10);
    private readonly UpcomingEventsFactory _factory = new();
    private readonly HttpClient _client;

    public UpcomingEventsApiSqliteTests() => _client = _factory.CreateClient();

    [Fact]
    public async Task Upcoming_OrdersFeaturedAndRegularByStartEndAndId_BeforeApplyingLimit()
    {
        var lateFeatured = Event("late-featured", 14, 16, featured: true);
        var earlyFeatured = Event("early-featured", 7, 9, featured: true);
        var earlyRegular = Event("early-regular", 1, 2);
        var laterRegular = Event("later-regular", 3, 10);
        var greaterId = Event("second-tied", 3, 4);
        greaterId.Id = Guid.Parse("00000000-0000-0000-0000-000000000002");
        var lesserId = Event("first-tied", 3, 4);
        lesserId.Id = Guid.Parse("00000000-0000-0000-0000-000000000001");
        await SeedAsync(laterRegular, greaterId, lateFeatured, earlyRegular, lesserId, earlyFeatured);

        (await UpcomingAsync(6)).Select(e => e.Id).Should().Equal(
            earlyFeatured.Id, lateFeatured.Id, earlyRegular.Id, lesserId.Id, greaterId.Id, laterRegular.Id);
        (await UpcomingAsync(3)).Select(e => e.Id).Should().Equal(
            earlyFeatured.Id, lateFeatured.Id, earlyRegular.Id);
    }

    [Fact]
    public async Task Upcoming_FiltersByPublicationTypeAndLocalEndDate_BeforeApplyingLimit()
    {
        var ended = Event("ended-featured", -5, -2, featured: true);
        // At 23:58 UTC it is tomorrow in Istanbul and still today in Los Angeles.
        var locallyEnded = Event("ended-in-istanbul", -2, 0, featured: true, zone: "Europe/Istanbul");
        var stillOngoing = Event("ongoing-in-la", -2, 0, featured: true, zone: "America/Los_Angeles");
        var draft = Event("draft-featured", 1, 2, featured: true, status: ExhibitionStatus.Draft);
        var archived = Event("archived-featured", 1, 2, featured: true, status: ExhibitionStatus.Archived);
        var exhibition = Event("regular-exhibition", 1, 3);
        var conference = Event("regular-conference", 1, 3, type: ExhibitionType.Conference);
        var featuredConference = Event("featured-conference", 8, 9, featured: true, type: ExhibitionType.Conference);
        await SeedAsync(ended, locallyEnded, stillOngoing, draft, archived, exhibition, conference, featuredConference);

        (await UpcomingAsync(2)).Select(e => e.Id).Should().Equal(stillOngoing.Id, exhibition.Id);
        (await UpcomingAsync(20)).Select(e => e.Id).Should().Equal(stillOngoing.Id, exhibition.Id);
        (await UpcomingAsync(6, ExhibitionType.Conference)).Select(e => e.Id).Should().Equal(featuredConference.Id, conference.Id);
    }

    [Fact]
    public async Task Upcoming_IncludesAnEventEndingOnThePreviousUtcDate_WhileItIsStillThatDateLocally()
    {
        _factory.Clock.UtcNow = _factory.Clock.UtcNow.AddHours(-23);
        var stillOngoing = Event("still-yesterday-in-la", -3, -1, zone: "America/Los_Angeles");
        await SeedAsync(stillOngoing);

        (await UpcomingAsync(1)).Select(e => e.Id).Should().Equal(stillOngoing.Id);
    }

    [Fact]
    public async Task Upcoming_DoesNotCacheAFeaturedEventPastItsLocalEndDate()
    {
        var ending = Event("ending-at-midnight", -1, 0, featured: true);
        var later = Event("later-event", 1, 2);
        await SeedAsync(ending, later);

        (await UpcomingAsync(1)).Select(e => e.Id).Should().Equal(ending.Id);
        _factory.Clock.UtcNow = _factory.Clock.UtcNow.AddMinutes(3);
        (await UpcomingAsync(1)).Select(e => e.Id).Should().Equal(later.Id);
    }

    [Theory]
    [InlineData(ExhibitionType.Exhibition)]
    [InlineData(ExhibitionType.Conference)]
    public async Task Upcoming_TogglingFeaturedThroughAdminEvictsWarmTypeCache(ExhibitionType type)
    {
        var early = Event("early", 1, 2, type: type);
        var late = Event("late", 8, 9, type: type);
        await SeedAsync(early, late);

        (await UpcomingAsync(1, type)).Select(e => e.Id).Should().Equal(early.Id);
        using var cachedResponse = await _client.GetAsync(UpcomingUrl(1, type));
        cachedResponse.Headers.Age.Should().NotBeNull("the endpoint must be cached before exercising eviction");

        using var login = await _client.PostAsJsonAsync("/api/v1/auth/login",
            new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
        login.EnsureSuccessStatusCode();
        var auth = (await login.Content.ReadFromJsonAsync<AuthResponse>())!;

        await SetFeaturedAsync(late, true, auth.AccessToken);
        (await UpcomingAsync(1, type)).Select(e => e.Id).Should().Equal(late.Id);
        await SetFeaturedAsync(late, false, auth.AccessToken);
        (await UpcomingAsync(1, type)).Select(e => e.Id).Should().Equal(early.Id);
    }

    private async Task SetFeaturedAsync(Exhibition e, bool featured, string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/exhibitions/{e.Id}")
        {
            Content = JsonContent.Create(new UpdateExhibitionRequest
            {
                Type = e.Type,
                StartDate = e.StartDate,
                EndDate = e.EndDate,
                TimeZoneId = e.TimeZoneId,
                VenueId = e.VenueId,
                IsFeatured = featured,
                Translations = e.Translations.Select(t => new AdminExhibitionTranslationDto
                {
                    Locale = t.Locale,
                    Name = t.Name,
                    Slug = t.Slug
                }).ToList()
            })
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await _client.SendAsync(request);
        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    private async Task<List<ExhibitionListDto>> UpcomingAsync(int limit, ExhibitionType type = ExhibitionType.Exhibition)
        => (await _client.GetFromJsonAsync<List<ExhibitionListDto>>(UpcomingUrl(limit, type)))!;

    private static string UpcomingUrl(int limit, ExhibitionType type)
        => $"/api/v1/exhibitions/upcoming?limit={limit}&type={type}&lang=ar";

    private async Task SeedAsync(params Exhibition[] events)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
        var venue = new Venue { Id = Guid.NewGuid() };
        db.Venues.Add(venue);
        foreach (var e in events)
        {
            e.VenueId = venue.Id;
        }
        db.Exhibitions.AddRange(events);
        await db.SaveChangesAsync();
    }

    private static Exhibition Event(string slug, int startOffset, int endOffset, bool featured = false,
        ExhibitionType type = ExhibitionType.Exhibition, ExhibitionStatus status = ExhibitionStatus.Published,
        string zone = "UTC") => new()
    {
        Type = type,
        Status = status,
        StartDate = UtcDate.AddDays(startOffset),
        EndDate = UtcDate.AddDays(endOffset),
        TimeZoneId = zone,
        IsFeatured = featured,
        Translations = [new() { Locale = "ar", Name = slug, Slug = slug }]
    };

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private sealed class UpcomingEventsFactory : SqliteWebApplicationFactory
    {
        public TestClock Clock { get; } = new();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<TimeProvider>();
                services.AddSingleton<TimeProvider>(Clock);
            });
        }
    }

    private sealed class TestClock : TimeProvider
    {
        public DateTimeOffset UtcNow { get; set; } = new(2030, 3, 10, 23, 58, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => UtcNow;
    }
}
