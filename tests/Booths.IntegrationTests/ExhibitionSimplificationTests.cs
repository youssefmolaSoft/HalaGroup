using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Exhibitions.Dtos.Admin;
using FluentAssertions;

namespace Booths.IntegrationTests;

public class ExhibitionSimplificationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ExhibitionSimplificationTests(CustomWebApplicationFactory factory)
    {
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
    public async Task CreateAndPublish_SanitizesScriptTag_NormalizesPhone_AndHidesInternalContactFromPublicEndpoints()
    {
        var token = await LoginAdminAsync();

        // Create a venue for the test
        var venueMsg = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/venues");
        venueMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        venueMsg.Content = JsonContent.Create(new
        {
            translations = new[]
            {
                new { locale = "ar", name = "مركز الاختبار", country = "تركيا", city = "إسطنبول", address = "شارع 1" },
                new { locale = "en", name = "Test Venue", country = "Turkey", city = "Istanbul", address = "Street 1" }
            }
        });
        var venueRes = await _client.SendAsync(venueMsg);
        venueRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var venueId = (await venueRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var slugEn = $"simplified-expo-{Guid.NewGuid():N}";
        var slugAr = $"simplified-expo-ar-{Guid.NewGuid():N}";
        var req = new CreateExhibitionRequest
        {
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(14)),
            TimeZoneId = "Europe/Istanbul",
            EditionNumber = 9,
            IsFeatured = true,
            VenueId = venueId,
            ContactPersonName = "Internal Rep",
            ContactPhone = "0090 555 123 4567",
            Translations = new List<AdminExhibitionTranslationDto>
            {
                new()
                {
                    Locale = "ar",
                    Name = "معرض مبسط",
                    Slug = slugAr,
                    ShortDescription = "وصف مختصر",
                    Description = "<p>تفاصيل</p><ul><li>ميزة 1</li></ul><script>alert('xss')</script>"
                },
                new()
                {
                    Locale = "en",
                    Name = "Simplified Expo",
                    Slug = slugEn,
                    ShortDescription = "Short desc",
                    Description = "<p>Overview</p><ul><li>Bullet 1</li></ul><script>alert('xss')</script>"
                }
            }
        };

        var createMsg = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/exhibitions");
        createMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        createMsg.Content = JsonContent.Create(req);
        var createRes = await _client.SendAsync(createMsg);
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var expoId = (await createRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        // Publish
        var pubMsg = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/admin/exhibitions/{expoId}/publish");
        pubMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(pubMsg)).StatusCode.Should().Be(HttpStatusCode.OK);

        // Verify Admin Detail has normalized E.164 phone and sanitized Description
        var adminMsg = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/admin/exhibitions/{expoId}");
        adminMsg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var adminDetail = await (await _client.SendAsync(adminMsg)).Content.ReadFromJsonAsync<AdminExhibitionDetailDto>(JsonOptions);
        adminDetail!.ContactPersonName.Should().Be("Internal Rep");
        adminDetail.ContactPhone.Should().Be("+905551234567");
        adminDetail.EditionYear.Should().Be(req.StartDate.Year);
        var enTrans = adminDetail.Translations.First(t => t.Locale == "en");
        enTrans.Description.Should().NotContain("<script");
        enTrans.Description.Should().Contain("<ul><li>Bullet 1</li></ul>");

        // Verify Public endpoints (list, upcoming, featured, by-slug) NEVER expose contactPersonName or contactPhone
        var publicUrls = new[]
        {
            "/api/v1/exhibitions?lang=en",
            "/api/v1/exhibitions/upcoming?lang=en",
            "/api/v1/exhibitions/featured?lang=en",
            $"/api/v1/exhibitions/{slugEn}?lang=en"
        };

        foreach (var url in publicUrls)
        {
            var pubRes = await _client.GetAsync(url);
            pubRes.StatusCode.Should().Be(HttpStatusCode.OK);
            var rawJson = await pubRes.Content.ReadAsStringAsync();
            rawJson.Should().NotContain("contactPersonName");
            rawJson.Should().NotContain("contactPhone");
            rawJson.Should().NotContain("Internal Rep");
            rawJson.Should().NotContain("+905551234567");
        }
    }

    [Fact]
    public async Task UploadBrochure_SpoofedPdfSignature_Returns400()
    {
        var token = await LoginAdminAsync();

        using var form = new MultipartFormDataContent();
        var fakePdf = new ByteArrayContent("<html>not a pdf</html>"u8.ToArray());
        fakePdf.Headers.ContentType = MediaTypeHeaderValue.Parse("application/pdf");
        form.Add(fakePdf, "file", "fake-brochure.pdf");

        var msg = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/media/upload?folder=exhibitions/brochures");
        msg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        msg.Content = form;

        var res = await _client.SendAsync(msg);
        res.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}
