using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.ServicePages.Dtos;
using Booths.Domain.Entities;
using FluentAssertions;

namespace Booths.IntegrationTests;

public class ServicePagesIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ServicePagesIntegrationTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAsAsync(string email, string password)
    {
        var res = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, password));
        res.EnsureSuccessStatusCode();
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        return auth!.AccessToken;
    }

    [Fact]
    public async Task AdminServicePages_EnforcesPermissions()
    {
        (await _client.GetAsync("/api/v1/admin/pages/services")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var editorToken = await LoginAsAsync("editor@halagroup.com", "Editor@Hala2026!");
        var req = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/pages/services");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", editorToken);
        (await _client.SendAsync(req)).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var viewerToken = await LoginAsAsync("viewer@halagroup.com", "Viewer@Hala2026!");
        var req2 = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/pages/services");
        req2.Headers.Authorization = new AuthenticationHeaderValue("Bearer", viewerToken);
        (await _client.SendAsync(req2)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task PublicServicePages_SeededB2BUnpublishedByDefault_AndCacheInvalidatedOnPublish()
    {
        // Seeded b2b-exhibitions starts unpublished -> 404
        var initial = await _client.GetAsync("/api/v1/pages/services/b2b-exhibitions?lang=ar");
        initial.StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Admin creates and publishes a new service page, verifying cache invalidation
        var adminToken = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");
        var createReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/pages/services");
        createReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        createReq.Content = JsonContent.Create(new SaveServicePageRequest
        {
            Slug = "cache-test-service",
            IconKey = "globe",
            IsPublished = false,
            CtaMode = ServicePageCtaMode.Contact,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "خدمة تجريبية", CtaTitle = "تواصل", CtaButtonLabel = "ابدا" },
                new() { Locale = "en", Title = "Test Service", CtaTitle = "Contact", CtaButtonLabel = "Start" }
            }
        });

        var createRes = await _client.SendAsync(createReq);
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await createRes.Content.ReadFromJsonAsync<AdminServicePageDetailDto>(JsonOptions);

        // Prime cache with 404 while unpublished
        (await _client.GetAsync("/api/v1/pages/services/cache-test-service?lang=ar")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Publish it
        var updateReq = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/pages/services/{created!.Id}");
        updateReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        updateReq.Headers.IfMatch.Add(new EntityTagHeaderValue($"\"{created.RowVersion}\""));
        updateReq.Content = JsonContent.Create(new SaveServicePageRequest
        {
            Slug = "cache-test-service",
            IconKey = "globe",
            IsPublished = true,
            CtaMode = ServicePageCtaMode.Contact,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "خدمة منشورة", CtaTitle = "تواصل", CtaButtonLabel = "ابدا" },
                new() { Locale = "en", Title = "Published Service", CtaTitle = "Contact", CtaButtonLabel = "Start" }
            }
        });

        var updateRes = await _client.SendAsync(updateReq);
        updateRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // Immediately visible on public endpoint (cache evicted)
        var afterPublish = await _client.GetAsync("/api/v1/pages/services/cache-test-service?lang=ar");
        afterPublish.StatusCode.Should().Be(HttpStatusCode.OK);
        var detail = await afterPublish.Content.ReadFromJsonAsync<PublicServiceDetailDto>(JsonOptions);
        detail!.Title.Should().Be("خدمة منشورة");
    }
}
