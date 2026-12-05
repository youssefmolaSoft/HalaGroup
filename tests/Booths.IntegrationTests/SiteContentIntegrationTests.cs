using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.SiteContent.Dtos;
using FluentAssertions;

namespace Booths.IntegrationTests;

public class SiteContentIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public SiteContentIntegrationTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAsAsync(string email, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, password));
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        return auth!.AccessToken;
    }

    [Fact]
    public async Task GetPublicHero_Anonymous_Returns200WithLocalizedContent()
    {
        var arResponse = await _client.GetAsync("/api/v1/site/hero?lang=ar");
        arResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var arDto = await arResponse.Content.ReadFromJsonAsync<PublicHeroDto>(JsonOptions);
        arDto.Should().NotBeNull();
        arDto!.ResolvedLocale.Should().Be("ar");
        arDto.TitleHighlight.Should().NotBeNullOrWhiteSpace();

        var enResponse = await _client.GetAsync("/api/v1/site/hero?lang=en");
        enResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var enDto = await enResponse.Content.ReadFromJsonAsync<PublicHeroDto>(JsonOptions);
        enDto.Should().NotBeNull();
        enDto!.ResolvedLocale.Should().Be("en");
    }

    [Fact]
    public async Task AdminHero_Unauthenticated_Returns401()
    {
        var response = await _client.GetAsync("/api/v1/admin/site/hero");
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task UpdateAdminHero_AsViewer_Returns403()
    {
        var token = await LoginAsAsync("viewer@halagroup.com", "Viewer@Hala2026!");
        var req = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/site/hero");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await _client.SendAsync(req);
        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task UpdateAdminHero_AsSuperAdmin_UpdatesAndReflectsInPublicEndpoint()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        var updatePayload = new UpdateHeroRequest
        {
            Translations = new List<HeroTranslationDto>
            {
                new()
                {
                    Locale = "ar",
                    Badge = "شارة محدثة للاختبار",
                    TitlePart1 = "عنوان محدث",
                    TitleHighlight = "معارض عالمية",
                    TitlePart2 = "في إسطنبول",
                    Description = "وصف جديد بالكامل من لوحة التحكم."
                },
                new()
                {
                    Locale = "en",
                    Badge = "Updated Test Badge",
                    TitlePart1 = "Updated Title",
                    TitleHighlight = "Global Expos",
                    TitlePart2 = "in Istanbul",
                    Description = "Brand new description from dashboard."
                },
                new()
                {
                    Locale = "tr",
                    Badge = "Güncel Test Rozeti",
                    TitlePart1 = "Güncel Başlık",
                    TitleHighlight = "Küresel Fuarlar",
                    TitlePart2 = "İstanbul'da",
                    Description = "Panelden yeni açıklama."
                }
            }
        };

        var putReq = new HttpRequestMessage(HttpMethod.Put, "/api/v1/admin/site/hero")
        {
            Content = JsonContent.Create(updatePayload)
        };
        putReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var putResponse = await _client.SendAsync(putReq);
        putResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        // Verify Public API reflects changes immediately
        var publicRes = await _client.GetAsync("/api/v1/site/hero?lang=ar");
        publicRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var publicDto = await publicRes.Content.ReadFromJsonAsync<PublicHeroDto>(JsonOptions);
        publicDto!.Badge.Should().Be("شارة محدثة للاختبار");
        publicDto.TitleHighlight.Should().Be("معارض عالمية");
    }

    [Fact]
    public async Task UpdateAdminHero_WithoutArabicTranslation_Returns400()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        var invalidPayload = new UpdateHeroRequest
        {
            Translations = new List<HeroTranslationDto>
            {
                new()
                {
                    Locale = "en",
                    Badge = "Only English",
                    TitlePart1 = "Part1",
                    TitleHighlight = "Highlight",
                    TitlePart2 = "Part2",
                    Description = "Missing Arabic"
                }
            }
        };

        var putReq = new HttpRequestMessage(HttpMethod.Put, "/api/v1/admin/site/hero")
        {
            Content = JsonContent.Create(invalidPayload)
        };
        putReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var putResponse = await _client.SendAsync(putReq);
        putResponse.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}
