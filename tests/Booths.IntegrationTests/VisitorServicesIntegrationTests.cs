using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.Venues.Dtos;
using Booths.Application.VisitorServices.Dtos;
using FluentAssertions;

namespace Booths.IntegrationTests;

public class VisitorServicesIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public VisitorServicesIntegrationTests(CustomWebApplicationFactory factory)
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

    private HttpRequestMessage CreateAuthorizedRequest(HttpMethod method, string url, string token, object? body = null)
    {
        var req = new HttpRequestMessage(method, url);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null)
        {
            req.Content = JsonContent.Create(body);
        }
        return req;
    }

    private async Task<Guid> CreateVenueAsync(string adminToken)
    {
        var venueReq = new CreateVenueRequest(
            "https://example.com",
            "41.0",
            "29.0",
            new List<VenueTranslationDto>
            {
                new("ar", "مركز إسطنبول", "بكركوي", "إسطنبول", "تركيا"),
                new("en", "Istanbul Center", "Bakirkoy", "Istanbul", "Turkey")
            });

        var res = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/venues", adminToken, venueReq));
        res.StatusCode.Should().Be(HttpStatusCode.Created);
        var venue = await res.Content.ReadFromJsonAsync<VenueDto>(JsonOptions);
        return venue!.Id;
    }

    [Fact]
    public async Task AdminVisitorServices_PermissionsMatchSectors_401And403Enforced()
    {
        // Unauthenticated -> 401
        var unauthRes = await _client.GetAsync("/api/v1/admin/visitor-services");
        unauthRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // Editor -> 403 (same as AdminSectorsController)
        var editorToken = await LoginAsAsync("editor@halagroup.com", "Editor@Hala2026!");
        var editorRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get, "/api/v1/admin/visitor-services", editorToken));
        editorRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        // Viewer -> 403
        var viewerToken = await LoginAsAsync("viewer@halagroup.com", "Viewer@Hala2026!");
        var viewerRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get, "/api/v1/admin/visitor-services", viewerToken));
        viewerRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        // SuperAdmin -> 200
        var adminToken = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");
        var adminRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get, "/api/v1/admin/visitor-services", adminToken));
        adminRes.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task CreateVisitorService_DefaultsToInactive_GeneratesSlugFromEnglishOnly_AndRequiresArAndEnToActivate()
    {
        var adminToken = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // 1. Arabic only without slug -> 422 (slug must never auto-generate from Arabic)
        var arabicOnlyNoSlug = new CreateVisitorServiceRequest(
            Slug: null,
            IconUrl: "https://cdn.example.com/icon.png",
            DisplayOrder: 1,
            Translations: new List<VisitorServiceTranslationDto>
            {
                new("ar", "خدمة عربية فقط", "وصف")
            });

        var failRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, arabicOnlyNoSlug));
        failRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 2. Arabic only WITH explicit slug -> created as IsActive = false
        var arabicOnlyWithSlug = new CreateVisitorServiceRequest(
            Slug: "arabic-only-manual-slug",
            IconUrl: "https://cdn.example.com/icon.png",
            DisplayOrder: 10,
            Translations: new List<VisitorServiceTranslationDto>
            {
                new("ar", "خدمة تحتاج ترجمة إنجليزية", "وصف")
            });

        var createdArRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, arabicOnlyWithSlug));
        createdArRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var createdAr = await createdArRes.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions);
        createdAr!.IsActive.Should().BeFalse();

        // 3. Activating Arabic-only visitor service succeeds (200 OK) under Arabic-first rule
        var activateArRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/visitor-services/{createdAr.Id}/activate", adminToken));
        activateArRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 3b. English-only service (missing Arabic) cannot be activated -> 422
        var enOnlyReq = new CreateVisitorServiceRequest(
            Slug: "english-only-no-ar",
            IconUrl: "https://cdn.example.com/icon2.png",
            DisplayOrder: 11,
            Translations: new List<VisitorServiceTranslationDto>
            {
                new("en", "English Only Service", "Desc")
            });
        var createdEnOnlyRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, enOnlyReq));
        createdEnOnlyRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var createdEnOnly = await createdEnOnlyRes.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions);
        var activateFailRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/visitor-services/{createdEnOnly!.Id}/activate", adminToken));
        activateFailRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 4. Create with English Name and empty Slug -> auto-generates slug from English Name, IsActive = false
        var enArRequest = new CreateVisitorServiceRequest(
            Slug: null,
            IconUrl: "https://cdn.example.com/airport.png",
            DisplayOrder: 2,
            Translations: new List<VisitorServiceTranslationDto>
            {
                new("ar", "استقبال المطار VIP", "توصيل خاص"),
                new("en", "VIP Airport Transfer & Lounge", "Private pickup")
            });

        var createdEnRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, enArRequest));
        createdEnRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var createdEn = await createdEnRes.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions);
        createdEn!.Slug.Should().Be("vip-airport-transfer-lounge");
        createdEn.IsActive.Should().BeFalse();

        // 5. Activate -> 200 & IsActive = true
        var activateOkRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/visitor-services/{createdEn.Id}/activate", adminToken));
        activateOkRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var activated = await activateOkRes.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions);
        activated!.IsActive.Should().BeTrue();
    }

    [Fact]
    public async Task CreateVisitorService_NormalizesSlugCasing_MixedCaseConflictsWithLowercase()
    {
        var adminToken = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        var mixedCaseReq = new CreateVisitorServiceRequest(
            Slug: "Hotel-Stay",
            IconUrl: "/icons/hotel.svg",
            DisplayOrder: 1,
            Translations: new List<VisitorServiceTranslationDto>
            {
                new("ar", "إقامة فندقية", null),
                new("en", "Hotel Stay", null)
            });

        var res1 = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, mixedCaseReq));
        res1.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await res1.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions);
        created!.Slug.Should().Be("hotel-stay");

        var lowerCaseReq = mixedCaseReq with { Slug = "hotel-stay" };
        var res2 = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, lowerCaseReq));
        res2.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task PublicList_OrdersByDisplayOrderThenName_HidesInactive_AndFallsBackToEnglish()
    {
        var adminToken = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Create 3 services: two active with same DisplayOrder=1 (ordered by Name), one active with DisplayOrder=0, and one inactive
        async Task<Guid> CreateService(string slug, int order, bool activate, params VisitorServiceTranslationDto[] trans)
        {
            var req = new CreateVisitorServiceRequest(slug, "/icon.png", order, trans.ToList());
            var res = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, req));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            var dto = await res.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions);
            if (activate)
            {
                var act = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/visitor-services/{dto!.Id}/activate", adminToken));
                act.StatusCode.Should().Be(HttpStatusCode.OK);
            }
            return dto!.Id;
        }

        var idOrder1B = await CreateService("svc-order1-b", 1, true,
            new("ar", "ب خدمة", null),
            new("en", "Beta Service", "Beta EN desc")); // no 'tr' -> should fallback to EN!

        var idOrder1A = await CreateService("svc-order1-a", 1, true,
            new("ar", "أ خدمة", null),
            new("en", "Alpha Service", "Alpha EN desc"),
            new("tr", "Alpha TR", "TR desc"));

        var idOrder0 = await CreateService("svc-order0", 0, true,
            new("ar", "أول خدمة", null),
            new("en", "Zero Order Service", null),
            new("tr", "Sıfır Sıra", null));

        var idInactive = await CreateService("svc-inactive-hidden", 0, false,
            new("ar", "مخفية", null),
            new("en", "Hidden Service", null));

        // Request in Turkish (?lang=tr)
        var publicRes = await _client.GetAsync("/api/v1/visitor-services?lang=tr");
        publicRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var list = await publicRes.Content.ReadFromJsonAsync<List<VisitorServicePublicDto>>(JsonOptions);
        list.Should().NotBeNull();

        list!.Should().NotContain(x => x.Id == idInactive);
        list.Should().Contain(x => x.Id == idOrder0);
        list.Should().Contain(x => x.Id == idOrder1A);
        list.Should().Contain(x => x.Id == idOrder1B);

        var idx0 = list.FindIndex(x => x.Id == idOrder0);
        var idx1A = list.FindIndex(x => x.Id == idOrder1A);
        var idx1B = list.FindIndex(x => x.Id == idOrder1B);

        idx0.Should().BeLessThan(idx1A);
        idx1A.Should().BeLessThan(idx1B);
        list[idx1B].Name.Should().Be("ب خدمة"); // Missing 'tr' fell back to 'ar'
        list[idx1B].Description.Should().BeNull();

        // Test Reorder: move idOrder1B to DisplayOrder = 0 and idOrder0 to DisplayOrder = 5
        var reorderReq = new ReorderVisitorServicesRequest(new List<VisitorServiceOrderItemDto>
        {
            new(idOrder1B, 0),
            new(idOrder0, 5)
        });
        var reorderRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Put, "/api/v1/admin/visitor-services/reorder", adminToken, reorderReq));
        reorderRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var afterReorder = await (await _client.GetAsync("/api/v1/visitor-services?lang=en")).Content.ReadFromJsonAsync<List<VisitorServicePublicDto>>(JsonOptions);
        afterReorder!.FindIndex(x => x.Id == idOrder1B).Should().BeLessThan(afterReorder.FindIndex(x => x.Id == idOrder0));
    }

    [Fact]
    public async Task ExhibitionLinking_DeleteProtection_AndInactiveVisibilityRules()
    {
        var adminToken = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");
        var venueId = await CreateVenueAsync(adminToken);

        // Create 2 active services + 1 inactive service + 1 unlinked service
        async Task<Guid> CreateService(string slug, bool activate)
        {
            var req = new CreateVisitorServiceRequest(slug, $"/icons/{slug}.svg", 1, new List<VisitorServiceTranslationDto>
            {
                new("ar", $"خدمة {slug}", "وصف"),
                new("en", $"Service {slug}", "Desc")
            });
            var res = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/visitor-services", adminToken, req));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            var dto = await res.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions);
            if (activate)
            {
                await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/visitor-services/{dto!.Id}/activate", adminToken));
            }
            return dto!.Id;
        }

        var activeSvc1 = await CreateService("hotel-link-test", true);
        var activeSvc2 = await CreateService("b2b-link-test", true);
        var inactiveSvc = await CreateService("inactive-link-test", false);
        var unlinkedSvc = await CreateService("unlinked-deletable", false);

        CreateExhibitionRequest BuildExpoRequest(string slugSuffix, List<Guid> serviceIds) => new()
        {
            StartDate = new DateOnly(2027, 6, 1),
            EndDate = new DateOnly(2027, 6, 5),
            TimeZoneId = "Europe/Istanbul",
            IsFeatured = true,
            VenueId = venueId,
            VisitorServiceIds = serviceIds,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = $"معرض {slugSuffix}", Slug = $"expo-{slugSuffix}-ar", ShortDescription = "وصف مختصر" },
                new() { Locale = "en", Name = $"Expo {slugSuffix}", Slug = $"expo-{slugSuffix}-en", ShortDescription = "Short desc" }
            }
        };

        // 1. Unknown visitorServiceId -> 422
        var badIdRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/exhibitions", adminToken, BuildExpoRequest("badid", new List<Guid> { Guid.NewGuid() })));
        badIdRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 2. Inactive visitorServiceId -> 422
        var inactiveIdRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/exhibitions", adminToken, BuildExpoRequest("inactivesvc", new List<Guid> { inactiveSvc })));
        inactiveIdRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 3. Valid active IDs -> 201 Created, then Publish -> 200
        var createRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/admin/exhibitions", adminToken, BuildExpoRequest("valid", new List<Guid> { activeSvc1, activeSvc2 })));
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var createdObj = await createRes.Content.ReadFromJsonAsync<JsonElement>();
        var expoId = createdObj.GetProperty("id").GetGuid();

        var publishRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/exhibitions/{expoId}/publish", adminToken));
        publishRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // Verify Public Detail and Featured include both active visitor services (with description)
        var publicDetail = await (await _client.GetAsync("/api/v1/exhibitions/expo-valid-en?lang=en")).Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        publicDetail!.VisitorServices.Should().HaveCount(2);
        publicDetail.VisitorServices.Select(vs => vs.Id).Should().Contain(new[] { activeSvc1, activeSvc2 });
        publicDetail.VisitorServices[0].Description.Should().Be("Desc");

        var featuredDetail = await (await _client.GetAsync("/api/v1/exhibitions/featured?lang=en")).Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        featuredDetail!.VisitorServices.Should().HaveCount(2);

        // 4. Hard-delete protection: linked service cannot be deleted -> 422
        var deleteLinkedRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Delete, $"/api/v1/admin/visitor-services/{activeSvc1}", adminToken));
        deleteLinkedRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Unlinked service CAN be hard-deleted -> 204
        var deleteUnlinkedRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Delete, $"/api/v1/admin/visitor-services/{unlinkedSvc}", adminToken));
        deleteUnlinkedRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // 5. Deactivate activeSvc1 -> hidden from public exhibition detail, STILL visible in admin exhibition detail
        var deactivateRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/admin/visitor-services/{activeSvc1}/deactivate", adminToken));
        deactivateRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var publicAfterDeactivate = await (await _client.GetAsync("/api/v1/exhibitions/expo-valid-en?lang=en")).Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        publicAfterDeactivate!.VisitorServices.Should().HaveCount(1);
        publicAfterDeactivate.VisitorServices[0].Id.Should().Be(activeSvc2);

        var adminAfterDeactivate = await (await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get, $"/api/v1/admin/exhibitions/{expoId}", adminToken))).Content.ReadFromJsonAsync<AdminExhibitionDetailDto>(JsonOptions);
        adminAfterDeactivate!.VisitorServiceIds.Should().Contain(new[] { activeSvc1, activeSvc2 });

        // 6. Updating existing exhibition keeping already-linked inactive activeSvc1 succeeds -> 204
        var updateKeepExistingRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Put, $"/api/v1/admin/exhibitions/{expoId}", adminToken, BuildExpoRequest("valid", new List<Guid> { activeSvc1, activeSvc2 })));
        updateKeepExistingRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // Adding a NEW inactive service on update fails -> 422
        var updateAddNewInactiveRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Put, $"/api/v1/admin/exhibitions/{expoId}", adminToken, BuildExpoRequest("valid", new List<Guid> { activeSvc1, activeSvc2, inactiveSvc })));
        updateAddNewInactiveRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
    }
}
