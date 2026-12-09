using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Constants;
using Booths.Application.Auth.Dtos;
using Booths.Application.LegalPages.Dtos;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Data.Configurations;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.IntegrationTests;

public class LegalPagesWebApplicationFactory : SqliteWebApplicationFactory
{
    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["RateLimiting:LegalPagesAdminPermitLimit"] = "1000",
                ["RateLimiting:LegalPagesPublicPermitLimit"] = "1000"
            });
        });
    }
}

public class LegalPagesApiSqliteTests : IClassFixture<LegalPagesWebApplicationFactory>
{
    private readonly LegalPagesWebApplicationFactory _factory;
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public LegalPagesApiSqliteTests(LegalPagesWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
    }

    private async Task<string> LoginAndGetTokenAsync(string email, string password)
    {
        var res = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, password));
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var auth = (await res.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions))!;
        return auth.AccessToken;
    }

    private static HttpRequestMessage Authed(HttpMethod method, string url, string token, object? body = null, string? ifMatch = null)
    {
        var req = new HttpRequestMessage(method, url);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (ifMatch != null) req.Headers.TryAddWithoutValidation("If-Match", ifMatch);
        if (body != null) req.Content = JsonContent.Create(body);
        return req;
    }

    private static string ValidArabicHtml(string marker = "") =>
        $"<h2>سياسة الاستخدام {marker}</h2><p>{string.Join(" ", Enumerable.Repeat("هذا نص قانوني كامل يوضح جميع حقوق والتزامات الأطراف عند استخدام المنصة الإلكترونية والمعارض والمؤتمرات الدولية.", 3))}</p>";

    [Fact]
    public async Task RolePermissions_EnforcedForViewerEditorAdminSuperAdmin()
    {
        var viewerToken = await LoginAndGetTokenAsync("viewer@halagroup.com", "Viewer@Hala2026!");
        var editorToken = await LoginAndGetTokenAsync("editor@halagroup.com", "Editor@Hala2026!");
        var superToken = await LoginAndGetTokenAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Unauthenticated blocked
        (await _client.GetAsync("/api/v1/admin/legal-pages")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // Viewer can read list, forbidden to write/publish/delete
        (await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/legal-pages", viewerToken))).StatusCode.Should().Be(HttpStatusCode.OK);
        var viewerCreate = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/legal-pages", viewerToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "viewer-blocked",
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "ممنوع", ContentHtml = ValidArabicHtml() }]
        }));
        viewerCreate.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        // Editor cannot create published page directly -> 403
        var editorPublishAttempt = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/legal-pages", editorToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "editor-publish-blocked",
            IsPublished = true,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "نشر محظور", ContentHtml = ValidArabicHtml() }]
        }));
        editorPublishAttempt.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        // Editor can create unpublished draft -> 201
        var editorDraftRes = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/legal-pages", editorToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "editor-draft-ok",
            IsPublished = false,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "مسودة محرر", ContentHtml = ValidArabicHtml() }]
        }));
        editorDraftRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var draft = (await editorDraftRes.Content.ReadFromJsonAsync<AdminLegalPageDetailDto>(JsonOptions))!;

        // Public endpoints do NOT leak draft (404)
        (await _client.GetAsync("/api/v1/legal-pages/editor-draft-ok")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Admin preview DOES work with Read permission
        (await _client.SendAsync(Authed(HttpMethod.Get, $"/api/v1/admin/legal-pages/{draft.Id}/preview", editorToken))).StatusCode.Should().Be(HttpStatusCode.OK);

        // Editor cannot publish -> 403
        (await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/legal-pages/{draft.Id}/publish", editorToken, new PublishLegalPageRequest())))
            .StatusCode.Should().Be(HttpStatusCode.Forbidden);

        // SuperAdmin publishes -> 200
        var pubRes = await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/legal-pages/{draft.Id}/publish", superToken, new PublishLegalPageRequest(), $"\"{draft.RowVersion}\""));
        pubRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var published = (await pubRes.Content.ReadFromJsonAsync<AdminLegalPageDetailDto>(JsonOptions))!;

        // Editor cannot edit or delete published page -> 403
        (await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/legal-pages/{draft.Id}", editorToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "editor-draft-ok",
            IsPublished = true,
            RowVersion = published.RowVersion,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "محاولة تعديل", ContentHtml = ValidArabicHtml() }]
        }))).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        (await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/legal-pages/{draft.Id}", editorToken)))
            .StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Concurrency409_CacheEviction_PublicNoRevisions_AndAuditLogs()
    {
        var superToken = await LoginAndGetTokenAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Create and publish custom page
        var createRes = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/legal-pages", superToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "cache-test-legal",
            IsPublished = true,
            ShowInFooter = true,
            FooterOrder = 10,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "العنوان الأول", ContentHtml = ValidArabicHtml("1") }]
        }));
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var page = (await createRes.Content.ReadFromJsonAsync<AdminLegalPageDetailDto>(JsonOptions))!;

        // Warm OutputCache for public endpoints
        var pub1 = await _client.GetFromJsonAsync<PublicLegalPageDetailDto>("/api/v1/legal-pages/cache-test-legal?lang=ar", JsonOptions);
        pub1!.Title.Should().Be("العنوان الأول");
        var rawPub = await _client.GetStringAsync("/api/v1/legal-pages/cache-test-legal?lang=ar");
        rawPub.Should().NotContain("revisions").And.NotContain("CreatedBy").And.NotContain("RowVersion");

        // Stale If-Match -> 409 Conflict
        var stalePut = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/legal-pages/{page.Id}", superToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "cache-test-legal",
            IsPublished = true,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "تعديل مرفوض", ContentHtml = ValidArabicHtml("2") }]
        }, "\"stale-etag\""));
        stalePut.StatusCode.Should().Be(HttpStatusCode.Conflict);

        // Valid update -> evicts OutputCache immediately
        var updateRes = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/legal-pages/{page.Id}", superToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "cache-test-legal",
            IsPublished = true,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "العنوان المحدث", ContentHtml = ValidArabicHtml("3") }]
        }, $"\"{page.RowVersion}\""));
        updateRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var pub2 = await _client.GetFromJsonAsync<PublicLegalPageDetailDto>("/api/v1/legal-pages/cache-test-legal?lang=ar", JsonOptions);
        pub2!.Title.Should().Be("العنوان المحدث");

        // Delete -> evicts cache -> 404 publicly
        var delRes = await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/legal-pages/{page.Id}", superToken));
        delRes.StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await _client.GetAsync("/api/v1/legal-pages/cache-test-legal")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Verify audit log entries recorded
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
        var events = await db.SecurityAuditLogs
            .Where(l => l.Details != null && l.Details.Contains(page.Id.ToString()))
            .Select(l => l.EventType)
            .ToListAsync();
        events.Should().Contain([SecurityEventType.LegalPageCreated, SecurityEventType.LegalPageUpdated, SecurityEventType.LegalPageDeleted]);
    }

    [Fact]
    public async Task UnpublishPrivacyWhileWhatsAppActive_ReturnsWarningUnlessConfirmed_AndByKindResolvesPrivacy()
    {
        var superToken = await LoginAndGetTokenAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Seed an active published Exhibition with WhatsApp registration enabled
        Guid expoId;
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider;
            var context = db.GetRequiredService<BoothsDbContext>();
            var venue = context.Venues.FirstOrDefault() ?? new Venue { Id = Guid.NewGuid(), CreatedAtUtc = DateTime.UtcNow };
            if (!context.Venues.Any())
            {
                venue.Translations.Add(new VenueTranslation { VenueId = venue.Id, Locale = "ar", Name = "قاعة الاختبار", Address = "طريق الملك فهد", City = "الرياض", Country = "السعودية" });
                context.Venues.Add(venue);
            }
            expoId = Guid.NewGuid();
            var ex = new Exhibition
            {
                Id = expoId,
                Type = ExhibitionType.Exhibition,
                Status = ExhibitionStatus.Published,
                StartDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10),
                EndDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(13),
                TimeZoneId = "UTC",
                VenueId = venue.Id,
                RegistrationWhatsAppNumber = "905551234567"
            };
            ex.Translations.Add(new ExhibitionTranslation { ExhibitionId = expoId, Locale = "ar", Name = "معرض واتساب", Slug = $"wa-{expoId:N}", ShortDescription = "وصف مختصر للمعرض التجريبي" });
            context.Exhibitions.Add(ex);
            await context.SaveChangesAsync();
        }

        // Fill & publish PrivacyPolicy system page
        var pRes = await _client.SendAsync(Authed(HttpMethod.Get, $"/api/v1/admin/legal-pages/{LegalPageSeedIds.PrivacyId}", superToken));
        pRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var pDto = (await pRes.Content.ReadFromJsonAsync<AdminLegalPageDetailDto>(JsonOptions))!;

        var updRes = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/legal-pages/{pDto.Id}", superToken, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.PrivacyPolicy,
            Slug = pDto.Slug,
            IsPublished = true,
            ShowInFooter = true,
            FooterOrder = 1,
            RowVersion = pDto.RowVersion,
            Translations =
            [
                new AdminLegalPageTranslationDto { Locale = "ar", Title = "سياسة الخصوصية", ContentHtml = ValidArabicHtml("الخصوصية") },
                new AdminLegalPageTranslationDto { Locale = "en", Title = "", ContentHtml = "" },
                new AdminLegalPageTranslationDto { Locale = "tr", Title = "", ContentHtml = "" }
            ]
        }));
        updRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var pubPrivacy = (await updRes.Content.ReadFromJsonAsync<AdminLegalPageDetailDto>(JsonOptions))!;

        // Resolve via by-kind/PrivacyPolicy & alias by-kind/privacy
        var byKind = await _client.GetFromJsonAsync<PublicLegalPageDetailDto>("/api/v1/legal-pages/by-kind/privacy?lang=ar", JsonOptions);
        byKind!.Slug.Should().Be("privacy-policy");

        // Unpublish without confirm -> 409 warning with requiresConfirmation = true
        var unpubWarn = await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/legal-pages/{pDto.Id}/unpublish", superToken, new UnpublishLegalPageRequest
        {
            Confirm = false,
            RowVersion = pubPrivacy.RowVersion
        }));
        unpubWarn.StatusCode.Should().Be(HttpStatusCode.Conflict);
        var warnBody = await unpubWarn.Content.ReadAsStringAsync();
        warnBody.Should().Contain("requiresConfirmation");

        // Unpublish with Confirm = true -> 200 OK
        var unpubOk = await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/legal-pages/{pDto.Id}/unpublish", superToken, new UnpublishLegalPageRequest
        {
            Confirm = true,
            RowVersion = pubPrivacy.RowVersion
        }));
        unpubOk.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task OversizedRequestBody_RejectedEarly()
    {
        var superToken = await LoginAndGetTokenAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");
        var hugePayload = new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "oversized-body",
            Translations =
            [
                new AdminLegalPageTranslationDto
                {
                    Locale = "ar",
                    Title = "حجم كبير",
                    ContentHtml = "<p>" + new string('x', 600_000) + "</p>"
                }
            ]
        };

        var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/legal-pages", superToken, hugePayload));
        res.IsSuccessStatusCode.Should().BeFalse();
        ((int)res.StatusCode).Should().BeOneOf(400, 413, 422);
    }
}
