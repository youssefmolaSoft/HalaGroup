using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.IntegrationTests;

public class ConferencesIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ConferencesIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAdminAsync()
    {
        var res = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        return auth!.AccessToken;
    }

    [Fact]
    public async Task Conferences_EndToEnd_WrongType404_CacheIsolation_SharedInvalidation_Permissions_AndAudit()
    {
        var token = await LoginAdminAsync();

        // 1. Permission check on admin conferences list
        var viewerLogin = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("viewer@halagroup.com", "Viewer@Hala2026!"));
        var viewerToken = (await viewerLogin.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions))!.AccessToken;
        var forbiddenReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions")
        {
            Content = JsonContent.Create(new CreateExhibitionRequest())
        };
        forbiddenReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", viewerToken);
        (await _client.SendAsync(forbiddenReq)).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        // 2. Create shared Sector and Venue
        var sectorSuffix = Guid.NewGuid().ToString("N")[..6];
        var secCreate = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        secCreate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        secCreate.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "en", name = $"SharedTech-{sectorSuffix}", slug = $"shared-tech-{sectorSuffix}" },
                new { locale = "ar", name = $"تقنية-{sectorSuffix}", slug = $"shared-tech-ar-{sectorSuffix}" }
            }
        });
        var secRes = await _client.SendAsync(secCreate);
        secRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var sectorId = (await secRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var venueCreate = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        venueCreate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        venueCreate.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = "مركز أنقرة للمؤتمرات", country = "تركيا", city = "أنقرة", address = "المركز" },
                new { locale = "en", name = "Ankara Congress", country = "Turkey", city = "Ankara", address = "Center" }
            }
        });
        var venueRes = await _client.SendAsync(venueCreate);
        venueRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var venueId = (await venueRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var expoSlug = $"e2e-expo-{Guid.NewGuid():N}";
        var confSlug = $"e2e-conf-{Guid.NewGuid():N}";
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // Create & publish Exhibition
        var createExpo = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        createExpo.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        createExpo.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(10),
            EndDate = today.AddDays(12),
            VenueId = venueId,
            SectorIds = new List<Guid> { sectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض تجريبي", Slug = $"{expoSlug}-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "E2E Expo", Slug = expoSlug, ShortDescription = "E2E exhibition" }
            }
        });
        var expoId = (await (await _client.SendAsync(createExpo)).Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        var pubExpo = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/admin/exhibitions/{expoId}/publish");
        pubExpo.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(pubExpo)).StatusCode.Should().Be(HttpStatusCode.OK);

        // Prime exhibition cache BEFORE creating conference
        var initialExpos = await _client.GetFromJsonAsync<PagedResult<ExhibitionListDto>>("/api/v1/exhibitions?lang=en", JsonOptions);
        initialExpos!.Items.Should().Contain(e => e.Slug == expoSlug);
        initialExpos.Items.Should().OnlyContain(e => e.Type == ExhibitionType.Exhibition);

        // Create & publish Conference
        var createConf = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        createConf.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        createConf.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(14),
            EndDate = today.AddDays(15),
            IsFeatured = true,
            VenueId = venueId,
            SectorIds = new List<Guid> { sectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر تجريبي", Slug = $"{confSlug}-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "E2E Conf", Slug = confSlug, ShortDescription = "E2E conference" }
            }
        });
        var createConfRes = await _client.SendAsync(createConf);
        createConfRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var confId = (await createConfRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var pubConf = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/admin/exhibitions/{confId}/publish");
        pubConf.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(pubConf)).StatusCode.Should().Be(HttpStatusCode.OK);

        // Wrong-type slug returns 404; right type returns 200 with Type = Conference
        (await _client.GetAsync($"/api/v1/exhibitions/{confSlug}?lang=en")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await _client.GetAsync($"/api/v1/exhibitions/{confSlug}?lang=en&type=Exhibition")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        var confDetailRes = await _client.GetAsync($"/api/v1/exhibitions/{confSlug}?lang=en&type=Conference");
        confDetailRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var confDetail = await confDetailRes.Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        confDetail!.Type.Should().Be(ExhibitionType.Conference);

        // Omitting type defaults to Exhibition and excludes conference
        var expoListAfter = await _client.GetFromJsonAsync<PagedResult<ExhibitionListDto>>("/api/v1/exhibitions?lang=en", JsonOptions);
        expoListAfter!.Items.Should().NotContain(e => e.Slug == confSlug);

        // Conference filters cache priming
        var filtersBefore = await _client.GetFromJsonAsync<PublicExhibitionFiltersDto>("/api/v1/exhibitions/filters?lang=en&type=Conference", JsonOptions);
        filtersBefore!.Sectors.Should().Contain(s => s.Id == sectorId && s.Name == $"SharedTech-{sectorSuffix}");

        // Shared entity mutation MUST evict BOTH Exhibition and Conference caches
        var secUpdate = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/sectors/{sectorId}");
        secUpdate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        secUpdate.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "en", name = $"RenamedTech-{sectorSuffix}", slug = $"shared-tech-{sectorSuffix}" },
                new { locale = "ar", name = $"تقنية-{sectorSuffix}", slug = $"shared-tech-ar-{sectorSuffix}" }
            }
        });
        (await _client.SendAsync(secUpdate)).StatusCode.Should().Be(HttpStatusCode.OK);

        var filtersAfter = await _client.GetFromJsonAsync<PublicExhibitionFiltersDto>("/api/v1/exhibitions/filters?lang=en&type=Conference", JsonOptions);
        filtersAfter!.Sectors.Should().Contain(s => s.Id == sectorId && s.Name == $"RenamedTech-{sectorSuffix}");

        var expoAfterSectorRename = await _client.GetFromJsonAsync<ExhibitionDetailDto>($"/api/v1/exhibitions/{expoSlug}?lang=en&type=Exhibition", JsonOptions);
        expoAfterSectorRename!.Sectors.Should().Contain(s => s.Name == $"RenamedTech-{sectorSuffix}");

        // Deleting sector/venue while linked to conference/exhibition returns 422
        var delSec = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/admin/sectors/{sectorId}");
        delSec.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(delSec)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Changing type on update returns 422 EventTypeImmutable
        var mutateTypeReq = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/exhibitions/{confId}");
        mutateTypeReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        mutateTypeReq.Content = JsonContent.Create(new UpdateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(14),
            EndDate = today.AddDays(15),
            VenueId = venueId,
            SectorIds = new List<Guid> { sectorId },
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر تجريبي", Slug = $"{confSlug}-ar", ShortDescription = "وصف" },
                new() { Locale = "en", Name = "E2E Conf", Slug = confSlug, ShortDescription = "E2E conference" }
            }
        });
        (await _client.SendAsync(mutateTypeReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Audit log records [Conference]
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
        var auditLogs = await db.SecurityAuditLogs
            .Where(l => l.EventType == SecurityEventType.ExhibitionCreated || l.EventType == SecurityEventType.ExhibitionPublished)
            .Select(l => l.Details)
            .ToListAsync();
        auditLogs.Should().Contain(d => d != null && d.Contains("[Conference]"));
    }

    [Fact]
    public async Task AdminExhibitions_RejectsEmptySlug_InvalidStatusFilter_AndEnglishOnlyConference()
    {
        var token = await LoginAdminAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var suffix = Guid.NewGuid().ToString("N")[..6];

        // Create a venue first
        var venueReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        venueReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        venueReq.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = $"قاعة-{suffix}", country = "تركيا", city = "إسطنبول", address = "المركز" }
            }
        });
        var venueRes = await _client.SendAsync(venueReq);
        venueRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var venueId = (await venueRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        // 1. Invalid status filter (status=9) returns 400 BadRequest
        var badStatusReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/exhibitions?status=9");
        badStatusReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var badStatusRes = await _client.SendAsync(badStatusReq);
        badStatusRes.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        // 2. Empty slug on Create returns 422 UnprocessableEntity
        var emptySlugCreate = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        emptySlugCreate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        emptySlugCreate.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(10),
            EndDate = today.AddDays(12),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض بدون رابط", Slug = "" }
            }
        });
        (await _client.SendAsync(emptySlugCreate)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 3. English-only Conference on Create returns 422 UnprocessableEntity
        var enOnlyConf = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        enOnlyConf.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        enOnlyConf.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(10),
            EndDate = today.AddDays(12),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "en", Name = "English Only Conf", Slug = $"en-only-{suffix}", ShortDescription = "Desc" }
            }
        });
        (await _client.SendAsync(enOnlyConf)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 4. Arabic-only Conference succeeds on Create (201), rejects empty slug on Update (422), and publishes (200)
        var arConf = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        arConf.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        arConf.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Conference,
            StartDate = today.AddDays(10),
            EndDate = today.AddDays(12),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر عربي فقط", Slug = $"ar-conf-{suffix}", ShortDescription = "وصف المؤتمر" }
            }
        });
        var arConfRes = await _client.SendAsync(arConf);
        arConfRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var confId = (await arConfRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        // Update with empty slug returns 422
        var emptySlugUpdate = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/exhibitions/{confId}");
        emptySlugUpdate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        emptySlugUpdate.Content = JsonContent.Create(new UpdateExhibitionRequest
        {
            StartDate = today.AddDays(10),
            EndDate = today.AddDays(12),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "مؤتمر عربي فقط", Slug = "" }
            }
        });
        (await _client.SendAsync(emptySlugUpdate)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Publish Arabic-only Conference succeeds (200)
        var pubReq = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/admin/exhibitions/{confId}/publish");
        pubReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(pubReq)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task AdminVenues_RejectsMissingTranslations_EmptyArabicName_InvalidLocale_AndReturnsArabicMessages()
    {
        var token = await LoginAdminAsync();

        // 1. Missing/empty translations returns 422 (never 500)
        var noTransReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        noTransReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        noTransReq.Content = JsonContent.Create(new { websiteUrl = "https://example.com" });
        var noTransRes = await _client.SendAsync(noTransReq);
        noTransRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 2. Empty Arabic name returns 422
        var emptyNameReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        emptyNameReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        emptyNameReq.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = "", address = "شارع", city = "إسطنبول", country = "تركيا" }
            }
        });
        (await _client.SendAsync(emptyNameReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 3. Unsupported locale 'de' returns 422
        var badLocaleReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        badLocaleReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        badLocaleReq.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = "قاعة", address = "شارع", city = "إسطنبول", country = "تركيا" },
                new { locale = "de", name = "Halle", address = "Strasse", city = "Berlin", country = "Germany" }
            }
        });
        (await _client.SendAsync(badLocaleReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 4. Missing/omitted city returns 422 with Arabic validation message (not English ModelState error)
        var missingCityReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        missingCityReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        missingCityReq.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = "قاعة", address = "شارع", country = "تركيا" }
            }
        });
        var missingCityRes = await _client.SendAsync(missingCityReq);
        missingCityRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
        var json = await missingCityRes.Content.ReadFromJsonAsync<JsonElement>();
        var cityErrors = json.GetProperty("errors").GetProperty("Translations[0].City").EnumerateArray().Select(e => e.GetString()).ToList();
        cityErrors.Should().Contain(m => m != null && m.Contains("المدينة مطلوبة"));
    }

    [Fact]
    public async Task AdminSectors_ValidatesTranslations_MaxLength_Locale_DuplicateSlug_IconUrl_AndJsonTypeLeak()
    {
        var token = await LoginAdminAsync();
        var suffix = Guid.NewGuid().ToString("N")[..6];

        // 1. Empty translations returns 422 (never 500)
        var emptyTransReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        emptyTransReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        emptyTransReq.Content = JsonContent.Create(new { translations = Array.Empty<object>() });
        (await _client.SendAsync(emptyTransReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 2. Whitespace Arabic name/slug returns 422
        var whitespaceReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        whitespaceReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        whitespaceReq.Content = JsonContent.Create(new
        {
            translations = new[] { new { locale = "ar", name = "   ", slug = "   " } }
        });
        (await _client.SendAsync(whitespaceReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 3. 300-char name returns 422 (never 500)
        var longNameReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        longNameReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        longNameReq.Content = JsonContent.Create(new
        {
            translations = new[] { new { locale = "ar", name = new string('أ', 300), slug = $"long-{suffix}" } }
        });
        (await _client.SendAsync(longNameReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 4. Unsupported locale 'de' returns 422
        var badLocaleReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        badLocaleReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        badLocaleReq.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = $"قطاع-{suffix}", slug = $"sec-ar-{suffix}" },
                new { locale = "de", name = "Technik", slug = $"sec-de-{suffix}" }
            }
        });
        (await _client.SendAsync(badLocaleReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 5. Invalid iconUrl returns 422
        var badIconReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        badIconReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        badIconReq.Content = JsonContent.Create(new
        {
            iconUrl = "notaurl",
            translations = new[] { new { locale = "ar", name = $"قطاع-{suffix}", slug = $"sec-icon-{suffix}" } }
        });
        (await _client.SendAsync(badIconReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 6. Sending name as a number returns 400 and does NOT leak internal DTO type name
        var numericNameReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        numericNameReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        numericNameReq.Content = new StringContent(
            $"{{\"translations\":[{{\"locale\":\"ar\",\"name\":123,\"slug\":\"num-{suffix}\"}}]}}",
            System.Text.Encoding.UTF8,
            "application/json");
        var numericNameRes = await _client.SendAsync(numericNameReq);
        numericNameRes.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var numericBody = await numericNameRes.Content.ReadAsStringAsync();
        numericBody.Should().NotContain("Booths.Application");
        numericBody.Should().NotContain("SectorTranslationDto");

        // 7. Create valid sector, then duplicate slug returns 422
        var dupSlug = $"dup-sec-{suffix}";
        var validReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        validReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        validReq.Content = JsonContent.Create(new
        {
            iconUrl = "https://example.com/icon.png",
            translations = new[] { new { locale = "ar", name = $"قطاع-{suffix}", slug = dupSlug } }
        });
        (await _client.SendAsync(validReq)).StatusCode.Should().Be(HttpStatusCode.Created);

        var dupReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        dupReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        dupReq.Content = JsonContent.Create(new
        {
            translations = new[] { new { locale = "ar", name = $"قطاع-تاني-{suffix}", slug = dupSlug } }
        });
        (await _client.SendAsync(dupReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 8. Updating an Arabic-only sector by adding an English translation succeeds (200 OK, never 500)
        var arOnlyCreate = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/sectors");
        arOnlyCreate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        arOnlyCreate.Content = JsonContent.Create(new
        {
            translations = new[] { new { locale = "ar", name = $"فنون-{suffix}", slug = $"arts-{suffix}" } }
        });
        var arOnlyRes = await _client.SendAsync(arOnlyCreate);
        arOnlyRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var createdId = (await arOnlyRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var addEnUpdate = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/sectors/{createdId}");
        addEnUpdate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        addEnUpdate.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = $"فنون-{suffix}", slug = $"arts-{suffix}" },
                new { locale = "en", name = $"Arts-{suffix}", slug = $"arts-en-{suffix}" }
            }
        });
        (await _client.SendAsync(addEnUpdate)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task AdminVisitorServices_RejectsEnglishOnly_InvalidIsActiveString_AndNonNumericDisplayOrderWithoutLeak()
    {
        var token = await LoginAdminAsync();
        var suffix = Guid.NewGuid().ToString("N")[..6];

        // 1. English-only (and/or isActive: true) returns 422
        var enOnlyReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/visitor-services");
        enOnlyReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        enOnlyReq.Content = JsonContent.Create(new
        {
            slug = $"vs-en-{suffix}",
            displayOrder = 1,
            isActive = true,
            translations = new[] { new { locale = "en", name = "VIP Lounge" } }
        });
        (await _client.SendAsync(enOnlyReq)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // 2. isActive as string "yes" returns 400 (never 201)
        var badIsActiveReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/visitor-services");
        badIsActiveReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        badIsActiveReq.Content = new StringContent(
            $"{{\"slug\":\"vs-yes-{suffix}\",\"displayOrder\":1,\"isActive\":\"yes\",\"translations\":[{{\"locale\":\"ar\",\"name\":\"خدمة\"}}]}}",
            System.Text.Encoding.UTF8,
            "application/json");
        (await _client.SendAsync(badIsActiveReq)).StatusCode.Should().Be(HttpStatusCode.BadRequest);

        // 3. DisplayOrder as "abc" returns 400 and does NOT leak CreateVisitorServiceRequest
        var badOrderReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/visitor-services");
        badOrderReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        badOrderReq.Content = new StringContent(
            $"{{\"slug\":\"vs-ord-{suffix}\",\"displayOrder\":\"abc\",\"translations\":[{{\"locale\":\"ar\",\"name\":\"خدمة\"}}]}}",
            System.Text.Encoding.UTF8,
            "application/json");
        var badOrderRes = await _client.SendAsync(badOrderReq);
        badOrderRes.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var body = await badOrderRes.Content.ReadAsStringAsync();
        body.Should().NotContain("Booths.Application");
        body.Should().NotContain("CreateVisitorServiceRequest");
    }

    [Fact]
    public async Task AdminHomeStats_RejectsZeroOrMissingTargetValue()
    {
        var token = await LoginAdminAsync();

        var getReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/site/sections/stats");
        getReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var getRes = await _client.SendAsync(getReq);
        getRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var current = await getRes.Content.ReadFromJsonAsync<JsonElement>();
        var rowVersion = current.GetProperty("rowVersion").GetString();

        var putReq = new HttpRequestMessage(HttpMethod.Put, "/api/v1/admin/site/sections/stats");
        putReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        putReq.Content = JsonContent.Create(new
        {
            isVisible = true,
            rowVersion,
            items = new[]
            {
                new
                {
                    value = 0,
                    suffix = "+",
                    sortOrder = 0,
                    isVisible = true,
                    translations = new[]
                    {
                        new { locale = "ar", label = "معرض دولي" }
                    }
                }
            }
        });
        var putRes = await _client.SendAsync(putReq);
        putRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task PublicExhibitionDetail_And_SitemapEndpoint_ReturnAlternates_UpdatedAt_AndCountryCode()
    {
        var token = await LoginAdminAsync();
        var suffix = Guid.NewGuid().ToString("N")[..6];
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // Create Venue in Turkey
        var venueReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        venueReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        venueReq.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = $"قاعة-{suffix}", address = "يشيل كوي", city = "إسطنبول", country = "تركيا" },
                new { locale = "en", name = $"Hall-{suffix}", address = "Yesilkoy", city = "Istanbul", country = "Turkey" }
            }
        });
        var venueRes = await _client.SendAsync(venueReq);
        venueRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var venueId = (await venueRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var arSlug = $"seo-expo-ar-{suffix}";
        var enSlug = $"seo-expo-en-{suffix}";
        var draftSlug = $"seo-draft-ar-{suffix}";

        // Create & publish exhibition with ar + en translations
        var createPub = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        createPub.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        createPub.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(30),
            EndDate = today.AddDays(33),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = $"معرض {suffix}", Slug = arSlug, ShortDescription = "وصف" },
                new() { Locale = "en", Name = $"Expo {suffix}", Slug = enSlug, ShortDescription = "Desc" }
            }
        });
        var pubCreateRes = await _client.SendAsync(createPub);
        pubCreateRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var pubId = (await pubCreateRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var publishReq = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/admin/exhibitions/{pubId}/publish");
        publishReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(publishReq)).StatusCode.Should().Be(HttpStatusCode.OK);

        // Create draft exhibition (must NOT appear in sitemap)
        var createDraft = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        createDraft.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        createDraft.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            Type = ExhibitionType.Exhibition,
            StartDate = today.AddDays(40),
            EndDate = today.AddDays(42),
            TimeZoneId = "Europe/Istanbul",
            VenueId = venueId,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = $"مسودة {suffix}", Slug = draftSlug, ShortDescription = "وصف" }
            }
        });
        (await _client.SendAsync(createDraft)).StatusCode.Should().Be(HttpStatusCode.Created);

        // 1. Detail DTO includes alternates, updatedAt, and venue.countryCode = TR
        var detailRes = await _client.GetAsync($"/api/v1/exhibitions/{arSlug}?type=1&lang=ar");
        detailRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var detail = await detailRes.Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        detail.Should().NotBeNull();
        detail!.UpdatedAt.Should().BeAfter(DateTime.UtcNow.AddMinutes(-5));
        detail.Venue.CountryCode.Should().Be("TR");
        detail.Alternates.Should().HaveCount(2);
        detail.Alternates.Should().Contain(a => a.Locale == "ar" && a.Slug == arSlug);
        detail.Alternates.Should().Contain(a => a.Locale == "en" && a.Slug == enSlug);

        // 2. Sitemap endpoint includes published exhibition with its alternates and excludes draft
        var sitemapRes = await _client.GetAsync("/api/v1/exhibitions/sitemap");
        sitemapRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var sitemapItems = await sitemapRes.Content.ReadFromJsonAsync<List<ExhibitionSitemapItemDto>>(JsonOptions);
        sitemapItems.Should().NotBeNull();
        sitemapItems!.Should().Contain(item =>
            item.Type == ExhibitionType.Exhibition &&
            item.Alternates.Any(a => a.Locale == "ar" && a.Slug == arSlug) &&
            item.Alternates.Any(a => a.Locale == "en" && a.Slug == enSlug));
        sitemapItems.Should().NotContain(item => item.Alternates.Any(a => a.Slug == draftSlug));
    }
}
