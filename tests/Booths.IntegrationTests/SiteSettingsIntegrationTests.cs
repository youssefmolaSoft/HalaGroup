using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.IntegrationTests;

public class SiteSettingsIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public SiteSettingsIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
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
    public async Task AdminSiteSettings_Unauthenticated_Returns401()
    {
        (await _client.GetAsync("/api/admin/site-settings")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await _client.PutAsJsonAsync("/api/admin/site-settings", new UpdateSiteSettingsRequest())).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task AdminSiteSettings_AsEditorAndViewer_Returns403()
    {
        foreach (var (email, pwd) in new[]
                 {
                     ("editor@halagroup.com", "Editor@Hala2026!"),
                     ("viewer@halagroup.com", "Viewer@Hala2026!")
                 })
        {
            var token = await LoginAsAsync(email, pwd);
            var req = new HttpRequestMessage(HttpMethod.Get, "/api/admin/site-settings");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var res = await _client.SendAsync(req);
            res.StatusCode.Should().Be(HttpStatusCode.Forbidden);

            var putReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/site-settings");
            putReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            putReq.Content = JsonContent.Create(new UpdateSiteSettingsRequest());
            (await _client.SendAsync(putReq)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        }
    }

    [Fact]
    public async Task SiteSettings_Lifecycle_Validation_Concurrency_PublicFiltering_Audit_AndEffectiveWhatsApp()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // 1. Get initial seeded empty settings
        var getReq = new HttpRequestMessage(HttpMethod.Get, "/api/admin/site-settings");
        getReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var getRes = await _client.SendAsync(getReq);
        getRes.StatusCode.Should().Be(HttpStatusCode.OK);
        getRes.Headers.ETag.Should().NotBeNull();
        var current = await getRes.Content.ReadFromJsonAsync<AdminSiteSettingsDto>(JsonOptions);
        current.Should().NotBeNull();

        // 2. Reject invalid URL / duplicate platform -> 422
        var badReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/site-settings");
        badReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        badReq.Content = JsonContent.Create(new UpdateSiteSettingsRequest
        {
            RowVersion = current!.RowVersion,
            SocialLinks = new List<AdminSocialLinkDto>
            {
                new() { Platform = SocialPlatform.Instagram, Url = "javascript:alert(1)", DisplayOrder = 0, IsActive = true }
            }
        });
        var badRes = await _client.SendAsync(badReq);
        badRes.StatusCode.Should().Be((HttpStatusCode)422);

        // 3. Concurrency conflict -> 409 (stale body RowVersion) and 412 (stale If-Match)
        var staleBodyReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/site-settings");
        staleBodyReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        staleBodyReq.Content = JsonContent.Create(new UpdateSiteSettingsRequest
        {
            RowVersion = "stale-version",
            Translations = current.Translations
        });
        (await _client.SendAsync(staleBodyReq)).StatusCode.Should().Be(HttpStatusCode.Conflict);

        var staleHeaderReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/site-settings");
        staleHeaderReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        staleHeaderReq.Headers.TryAddWithoutValidation("If-Match", "\"wrong-etag\"");
        staleHeaderReq.Content = JsonContent.Create(new UpdateSiteSettingsRequest
        {
            RowVersion = current.RowVersion,
            Translations = current.Translations
        });
        (await _client.SendAsync(staleHeaderReq)).StatusCode.Should().Be(HttpStatusCode.PreconditionFailed);

        // 4. Update with normalized phone/WhatsApp, ar+en addresses (missing tr -> fallback to en), and active+inactive ordered social links
        var updateReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/site-settings");
        updateReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        updateReq.Content = JsonContent.Create(new UpdateSiteSettingsRequest
        {
            RowVersion = current.RowVersion,
            Phone = "+90 (555) 111-22-33",
            Email = "contact@halagroup.example",
            WhatsAppNumber = "0090 555 444 55 66",
            Translations = new List<AdminSiteSettingsTranslationDto>
            {
                new() { Locale = "ar", Address = "إسطنبول، تركيا" },
                new() { Locale = "en", Address = "Istanbul, Turkey" },
                new() { Locale = "tr", Address = "" }
            },
            SocialLinks = new List<AdminSocialLinkDto>
            {
                new() { Platform = SocialPlatform.X, Url = "https://x.com/halagroup", DisplayOrder = 0, IsActive = false },
                new() { Platform = SocialPlatform.LinkedIn, Url = "https://www.linkedin.com/company/halagroup", DisplayOrder = 1, IsActive = true },
                new() { Platform = SocialPlatform.Instagram, Url = "https://instagram.com/halagroup", DisplayOrder = 2, IsActive = true }
            }
        });
        var updateRes = await _client.SendAsync(updateReq);
        updateRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var saved = await updateRes.Content.ReadFromJsonAsync<AdminSiteSettingsDto>(JsonOptions);
        saved!.Phone.Should().Be("+905551112233");
        saved.WhatsAppNumber.Should().Be("905554445566");

        // 5. Public endpoint in tr -> falls back to English address, hides inactive X link, keeps order (LinkedIn then Instagram), includes cache headers
        var pubTrRes = await _client.GetAsync("/api/v1/site-settings?lang=tr");
        pubTrRes.StatusCode.Should().Be(HttpStatusCode.OK);
        pubTrRes.Headers.CacheControl?.Public.Should().BeTrue();
        pubTrRes.Headers.CacheControl?.MaxAge.Should().Be(TimeSpan.FromSeconds(60));

        var pubTr = await pubTrRes.Content.ReadFromJsonAsync<PublicSiteSettingsDto>(JsonOptions);
        pubTr!.ResolvedLocale.Should().Be("en");
        pubTr.Address.Should().Be("Istanbul, Turkey");
        pubTr.Phone.Should().Be("+905551112233");
        pubTr.WhatsAppNumber.Should().Be("905554445566");
        pubTr.SocialLinks.Should().HaveCount(2);
        pubTr.SocialLinks.Select(l => l.Platform).Should().ContainInOrder(SocialPlatform.LinkedIn, SocialPlatform.Instagram);

        // 6. Verify GetEffectiveWhatsAppNumberAsync resolves global default vs exhibition override
        using var scope = _factory.Services.CreateScope();
        var svc = scope.ServiceProvider.GetRequiredService<ISiteSettingsService>();
        (await svc.GetEffectiveWhatsAppNumberAsync()).Should().Be("905554445566");
        (await svc.GetEffectiveWhatsAppNumberAsync("+971 50 123 4567")).Should().Be("971501234567");

        // 7. Verify Audit log contains updated fields and values
        var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
        var log = await db.SecurityAuditLogs
            .OrderByDescending(l => l.TimestampUtc)
            .FirstOrDefaultAsync(l => l.EventType == SecurityEventType.SiteSettingsUpdated);
        log.Should().NotBeNull();
        log!.Details.Should().Contain("905554445566");
        log.Details.Should().Contain("https://www.linkedin.com/company/halagroup");
    }
}
