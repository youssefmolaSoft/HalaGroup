using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.SiteSettings.Dtos;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.IntegrationTests;

public class ExhibitionWhatsAppRegistrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ExhibitionWhatsAppRegistrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAdminAsync()
    {
        var res = await _client.PostAsJsonAsync(
            "/api/v1/auth/login",
            new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        return auth!.AccessToken;
    }

    private async Task UpdateGlobalWhatsAppAsync(string token, string? whatsAppNumber)
    {
        var getReq = new HttpRequestMessage(HttpMethod.Get, "/api/admin/site-settings");
        getReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var getRes = await _client.SendAsync(getReq);
        getRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var current = await getRes.Content.ReadFromJsonAsync<AdminSiteSettingsDto>(JsonOptions);

        var putReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/site-settings");
        putReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        putReq.Headers.IfMatch.Add(new EntityTagHeaderValue($"\"{current!.RowVersion}\""));
        putReq.Content = JsonContent.Create(new UpdateSiteSettingsRequest
        {
            RowVersion = current.RowVersion,
            Phone = current.Phone,
            Email = current.Email,
            WhatsAppNumber = whatsAppNumber,
            Translations = current.Translations,
            SocialLinks = current.SocialLinks
        });
        var putRes = await _client.SendAsync(putReq);
        putRes.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task RegistrationWhatsApp_ResolutionOrder_Validation_AuditLog_AndPrivatePhoneIsolation()
    {
        var token = await LoginAdminAsync();

        // Start with no global WhatsApp configured
        await UpdateGlobalWhatsAppAsync(token, null);

        // Create venue
        var venueMsg = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        venueMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        venueMsg.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = "مركز واتساب", country = "تركيا", city = "إسطنبول", address = "شارع 1" },
                new { locale = "en", name = "WhatsApp Venue", country = "Turkey", city = "Istanbul", address = "Street 1" }
            }
        });
        var venueRes = await _client.SendAsync(venueMsg);
        venueRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var venueId = (await venueRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        // Reject invalid registration WhatsApp format
        var slugEn = $"wa-expo-{Guid.NewGuid():N}";
        var slugAr = $"wa-expo-ar-{Guid.NewGuid():N}";
        var invalidCreate = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        invalidCreate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        invalidCreate.Content = JsonContent.Create(new CreateExhibitionRequest
        {
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(12)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(15)),
            TimeZoneId = "Europe/Istanbul",
            IsFeatured = true,
            VenueId = venueId,
            ContactPhone = "+905559998888",
            RegistrationWhatsAppNumber = "05551234567", // Invalid: local format
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض واتساب", Slug = slugAr, ShortDescription = "وصف" },
                new() { Locale = "en", Name = "WhatsApp Expo", Slug = slugEn, ShortDescription = "Description" }
            }
        });
        var invalidRes = await _client.SendAsync(invalidCreate);
        invalidRes.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Create valid featured exhibition WITHOUT override
        var baseReq = new CreateExhibitionRequest
        {
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(12)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(15)),
            TimeZoneId = "Europe/Istanbul",
            IsFeatured = true,
            VenueId = venueId,
            ContactPersonName = "Secret Internal Coordinator",
            ContactPhone = "+905559998888",
            RegistrationWhatsAppNumber = null,
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new() { Locale = "ar", Name = "معرض واتساب", Slug = slugAr, ShortDescription = "وصف" },
                new() { Locale = "en", Name = "WhatsApp Expo", Slug = slugEn, ShortDescription = "Description" }
            }
        };

        var createMsg = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        createMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        createMsg.Content = JsonContent.Create(baseReq);
        var createRes = await _client.SendAsync(createMsg);
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var expoId = (await createRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var pubMsg = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/admin/exhibitions/{expoId}/publish");
        pubMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(pubMsg)).StatusCode.Should().Be(HttpStatusCode.OK);

        // 1) Neither override nor global -> registrationWhatsAppNumber is null
        var detailNoNum = await (await _client.GetAsync($"/api/v1/exhibitions/{slugEn}?lang=en"))
            .Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        detailNoNum!.RegistrationWhatsAppNumber.Should().BeNull();

        var featuredNoNum = await (await _client.GetAsync("/api/v1/exhibitions/featured?lang=en"))
            .Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        featuredNoNum!.RegistrationWhatsAppNumber.Should().BeNull();

        // 2) Set global SiteSettings WhatsApp -> detail and featured fall back to global (digits-only)
        await UpdateGlobalWhatsAppAsync(token, "+90 555 111 22 33");

        var detailGlobal = await (await _client.GetAsync($"/api/v1/exhibitions/{slugEn}?lang=en"))
            .Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        detailGlobal!.RegistrationWhatsAppNumber.Should().Be("905551112233");

        var featuredGlobal = await (await _client.GetAsync("/api/v1/exhibitions/featured?lang=en"))
            .Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        featuredGlobal!.RegistrationWhatsAppNumber.Should().Be("905551112233");

        // 3) Set per-exhibition override -> override wins over global, stored digits-only
        var updateMsg = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/exhibitions/{expoId}");
        updateMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        updateMsg.Content = JsonContent.Create(new UpdateExhibitionRequest
        {
            StartDate = baseReq.StartDate,
            EndDate = baseReq.EndDate,
            TimeZoneId = baseReq.TimeZoneId,
            IsFeatured = baseReq.IsFeatured,
            VenueId = baseReq.VenueId,
            ContactPersonName = baseReq.ContactPersonName,
            ContactPhone = baseReq.ContactPhone,
            RegistrationWhatsAppNumber = "+966 (50) 123-45 67",
            Translations = baseReq.Translations
        });
        (await _client.SendAsync(updateMsg)).StatusCode.Should().Be(HttpStatusCode.NoContent);

        var detailOverride = await (await _client.GetAsync($"/api/v1/exhibitions/{slugEn}?lang=en"))
            .Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        detailOverride!.RegistrationWhatsAppNumber.Should().Be("966501234567");

        var featuredOverride = await (await _client.GetAsync("/api/v1/exhibitions/featured?lang=en"))
            .Content.ReadFromJsonAsync<ExhibitionDetailDto>(JsonOptions);
        featuredOverride!.RegistrationWhatsAppNumber.Should().Be("966501234567");

        // Admin detail preserves private ContactPhone separately from normalized RegistrationWhatsAppNumber
        var adminGet = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/admin/exhibitions/{expoId}");
        adminGet.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var adminDetail = await (await _client.SendAsync(adminGet)).Content.ReadFromJsonAsync<AdminExhibitionDetailDto>(JsonOptions);
        adminDetail!.ContactPhone.Should().Be("+905559998888");
        adminDetail.RegistrationWhatsAppNumber.Should().Be("966501234567");

        // Public endpoints never leak private ContactPhone / ContactPersonName; upcoming list omits registrationWhatsAppNumber
        foreach (var url in new[]
                 {
                     "/api/v1/exhibitions/upcoming?lang=en",
                     "/api/v1/exhibitions/featured?lang=en",
                     $"/api/v1/exhibitions/{slugEn}?lang=en"
                 })
        {
            var rawJson = await (await _client.GetAsync(url)).Content.ReadAsStringAsync();
            rawJson.Should().NotContain("905559998888");
            rawJson.Should().NotContain("Secret Internal Coordinator");
            rawJson.Should().NotContain("contactPhone");
            if (url.Contains("/upcoming"))
            {
                rawJson.Should().NotContain("registrationWhatsAppNumber");
            }
        }

        // Verify audit log recorded the exhibition WhatsApp change
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
        var auditEntry = await db.SecurityAuditLogs
            .OrderByDescending(l => l.TimestampUtc)
            .FirstOrDefaultAsync(l =>
                l.EventType == SecurityEventType.ExhibitionRegistrationWhatsAppUpdated &&
                l.Details != null &&
                l.Details.Contains(expoId.ToString()));

        auditEntry.Should().NotBeNull();
        auditEntry!.Details.Should().Contain("966501234567");
    }
}
