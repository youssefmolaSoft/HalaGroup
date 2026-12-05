using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.Venues.Dtos;
using FluentAssertions;

namespace Booths.IntegrationTests;

public class FeaturedExhibitionTimeZoneTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public FeaturedExhibitionTimeZoneTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAsSuperAdminAsync()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        return auth!.AccessToken;
    }

    private HttpRequestMessage CreateAuthorizedRequest(HttpMethod method, string url, string token, object? body = null)
    {
        var req = new HttpRequestMessage(method, url);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null) req.Content = JsonContent.Create(body);
        return req;
    }

    [Fact]
    public async Task GetFeatured_IgnoresEndedFeaturedExhibitions_AndSelectsActiveOrUpcomingInExhibitionTimeZone()
    {
        var token = await LoginAsSuperAdminAsync();

        var venueRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/venues", token, new CreateVenueRequest(
            "https://example.com", "41.0", "29.0",
            new List<VenueTranslationDto>
            {
                new("ar", "مركز دبي", "شارع الشيخ زايد", "دبي", "الإمارات"),
                new("en", "Dubai Center", "Sheikh Zayed Rd", "Dubai", "UAE")
            })));
        venueRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var venueId = (await venueRes.Content.ReadFromJsonAsync<VenueDto>(JsonOptions))!.Id;

        var utcToday = DateOnly.FromDateTime(DateTime.UtcNow);

        // 1. Create & publish an ENDED featured exhibition (ended YESTERDAY in Asia/Dubai, so it passes the SQL -1 day buffer
        // and proves FirstOrDefault runs AFTER in-memory CalculateTemporalStatus filtering!)
        var pastExpoReq = new CreateExhibitionRequest
        {
            StartDate = utcToday.AddDays(-4),
            EndDate = utcToday.AddDays(-1),
            TimeZoneId = "Asia/Dubai",
            IsFeatured = true,
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض انتهى أمس مميز", Slug = "past-featured-ar", ShortDescription = "منتهي" },
                new() { Locale = "en", Name = "Past Featured Expo", Slug = "past-featured-en", ShortDescription = "Ended yesterday" }
            }
        };

        var pastCreateRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/exhibitions", token, pastExpoReq));
        pastCreateRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var pastId = (await pastCreateRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        (await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/exhibitions/{pastId}/publish", token)))
            .StatusCode.Should().Be(HttpStatusCode.OK);

        // Only an ended featured exhibition exists -> GET /featured must return 204 NoContent
        var noFeaturedRes = await _client.GetAsync("/api/v1/exhibitions/featured?lang=en");
        noFeaturedRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // 2. Create & publish an UPCOMING featured exhibition
        var futureExpoReq = new CreateExhibitionRequest
        {
            StartDate = utcToday.AddDays(5),
            EndDate = utcToday.AddDays(9),
            TimeZoneId = "Europe/Istanbul",
            IsFeatured = true,
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض قادم مميز", Slug = "future-featured-ar", ShortDescription = "قادم" },
                new() { Locale = "en", Name = "Future Featured Expo", Slug = "future-featured-en", ShortDescription = "Upcoming" }
            }
        };

        var futureCreateRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/exhibitions", token, futureExpoReq));
        futureCreateRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var futureId = (await futureCreateRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        (await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/exhibitions/{futureId}/publish", token)))
            .StatusCode.Should().Be(HttpStatusCode.OK);

        // Now GET /featured skips the past one and returns the upcoming one
        var featuredRes = await _client.GetAsync("/api/v1/exhibitions/featured?lang=en");
        featuredRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var featured = await featuredRes.Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        featured!.Id.Should().Be(futureId);
        featured.Slug.Should().Be("future-featured-en");
    }
}
