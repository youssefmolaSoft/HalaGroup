using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.HomeSections.Dtos;
using Booths.Application.SiteContent.Dtos;
using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;

namespace Booths.IntegrationTests;

public class HomeSectionsIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public HomeSectionsIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAsAsync(string email, string password)
    {
        var res = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, password));
        res.EnsureSuccessStatusCode();
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        return auth!.AccessToken;
    }

    private static byte[] CreateValidPngBytes(int width = 120, int height = 80)
    {
        using var img = new Image<Rgba32>(width, height);
        using var ms = new MemoryStream();
        img.SaveAsPng(ms);
        return ms.ToArray();
    }

    [Fact]
    public async Task AdminHomeSections_Permissions_EnforceAuthAndRoles()
    {
        (await _client.GetAsync("/api/v1/admin/site/sections/services")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var editorToken = await LoginAsAsync("editor@halagroup.com", "Editor@Hala2026!");
        var req = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/site/sections/services");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", editorToken);
        (await _client.SendAsync(req)).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var viewerToken = await LoginAsAsync("viewer@halagroup.com", "Viewer@Hala2026!");
        var req2 = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/site/sections/contact-cta");
        req2.Headers.Authorization = new AuthenticationHeaderValue("Bearer", viewerToken);
        (await _client.SendAsync(req2)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Testimonials_SingleFeaturedInvariant_SoftDisable_DeleteGuard_AndConcurrency409()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Create first featured testimonial
        var create1 = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/site/sections/testimonials");
        create1.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        create1.Content = JsonContent.Create(new UpsertTestimonialRequest
        {
            AuthorName = "Partner One",
            Rating = 5,
            IsActive = true,
            IsFeatured = true,
            SortOrder = 0,
            Translations = new List<AdminTestimonialTranslationDto>
            {
                new() { Locale = "ar", AuthorRole = "مدير", Quote = "تجربة رائعة" },
                new() { Locale = "en", AuthorRole = "Director", Quote = "Great experience" }
            }
        });
        var res1 = await _client.SendAsync(create1);
        res1.StatusCode.Should().Be(HttpStatusCode.Created);
        var dto1 = await res1.Content.ReadFromJsonAsync<AdminTestimonialDto>(JsonOptions);

        // Create second featured testimonial -> must atomically clear featured flag on first
        var create2 = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/site/sections/testimonials");
        create2.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        create2.Content = JsonContent.Create(new UpsertTestimonialRequest
        {
            AuthorName = "Partner Two",
            Rating = 5,
            IsActive = true,
            IsFeatured = true,
            SortOrder = 1,
            Translations = new List<AdminTestimonialTranslationDto>
            {
                new() { Locale = "ar", AuthorRole = "رئيس تنفيذي", Quote = "خدمة ممتازة" }
            }
        });
        var res2 = await _client.SendAsync(create2);
        res2.StatusCode.Should().Be(HttpStatusCode.Created);
        var dto2 = await res2.Content.ReadFromJsonAsync<AdminTestimonialDto>(JsonOptions);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
            var featuredCount = await db.Testimonials.CountAsync(t => t.IsFeatured);
            featuredCount.Should().Be(1);
            var firstInDb = await db.Testimonials.FindAsync(dto1!.Id);
            firstInDb!.IsFeatured.Should().BeFalse();
        }

        // Cannot delete featured testimonial -> 422
        var delFeatured = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/admin/site/sections/testimonials/{dto2!.Id}");
        delFeatured.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(delFeatured)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Stale RowVersion -> 409 Conflict
        var stalePut = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/site/sections/testimonials/{dto2.Id}");
        stalePut.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        stalePut.Content = JsonContent.Create(new UpsertTestimonialRequest
        {
            AuthorName = "Partner Two Updated",
            IsActive = false,
            IsFeatured = true,
            RowVersion = "stale-row-version",
            Translations = dto2.Translations
        });
        (await _client.SendAsync(stalePut)).StatusCode.Should().Be(HttpStatusCode.Conflict);

        // Soft-disable featured testimonial with valid RowVersion
        var validPut = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/site/sections/testimonials/{dto2.Id}");
        validPut.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        validPut.Content = JsonContent.Create(new UpsertTestimonialRequest
        {
            AuthorName = "Partner Two",
            IsActive = false,
            IsFeatured = true,
            RowVersion = dto2.RowVersion,
            Translations = dto2.Translations
        });
        (await _client.SendAsync(validPut)).StatusCode.Should().Be(HttpStatusCode.OK);

        // Clean up non-featured dto1
        var del1 = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/admin/site/sections/testimonials/{dto1!.Id}");
        del1.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(del1)).StatusCode.Should().Be(HttpStatusCode.NoContent);

        // Unfeature dto2 and delete
        var getAll = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/site/sections/testimonials");
        getAll.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var list = await (await _client.SendAsync(getAll)).Content.ReadFromJsonAsync<AdminTestimonialsSectionDto>(JsonOptions);
        var currentDto2 = list!.Items.First(x => x.Id == dto2.Id);

        var unfeaturePut = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/admin/site/sections/testimonials/{dto2.Id}");
        unfeaturePut.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        unfeaturePut.Content = JsonContent.Create(new UpsertTestimonialRequest
        {
            AuthorName = currentDto2.AuthorName,
            IsActive = false,
            IsFeatured = false,
            RowVersion = currentDto2.RowVersion,
            Translations = currentDto2.Translations
        });
        (await _client.SendAsync(unfeaturePut)).StatusCode.Should().Be(HttpStatusCode.OK);

        var del2 = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/admin/site/sections/testimonials/{dto2.Id}");
        del2.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(del2)).StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task Gallery_UploadValidation_AltTextRequired_AndPublicProjectionNoAdminFields()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Reject fake/invalid image file
        using var badForm = new MultipartFormDataContent();
        var badBytes = new ByteArrayContent("not-an-image"u8.ToArray());
        badBytes.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");
        badForm.Add(badBytes, "files", "spoofed.png");
        var badUpload = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/site/sections/gallery/upload");
        badUpload.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        badUpload.Content = badForm;
        (await _client.SendAsync(badUpload)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Upload valid PNG -> processed as WebP with dimensions
        using var goodForm = new MultipartFormDataContent();
        var pngBytes = new ByteArrayContent(CreateValidPngBytes(320, 200));
        pngBytes.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");
        goodForm.Add(pngBytes, "files", "expo-hall.png");
        var goodUpload = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/site/sections/gallery/upload");
        goodUpload.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        goodUpload.Content = goodForm;
        var uploadRes = await _client.SendAsync(goodUpload);
        uploadRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var uploaded = await uploadRes.Content.ReadFromJsonAsync<List<AdminGalleryImageDto>>(JsonOptions);
        uploaded!.Should().HaveCount(1);
        uploaded[0].Width.Should().Be(320);
        uploaded[0].Height.Should().Be(200);

        // Fetch gallery admin section
        var getGal = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/site/sections/gallery");
        getGal.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var galDto = await (await _client.SendAsync(getGal)).Content.ReadFromJsonAsync<AdminGallerySectionDto>(JsonOptions);

        // Try activating image without Arabic AltText -> 422
        var invalidActivate = new HttpRequestMessage(HttpMethod.Put, "/api/v1/admin/site/sections/gallery");
        invalidActivate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        invalidActivate.Content = JsonContent.Create(new UpdateGallerySectionRequest
        {
            IsVisible = true,
            RowVersion = galDto!.Section.RowVersion,
            Translations = galDto.Section.Translations,
            Images = new List<UpdateGalleryImageItemDto>
            {
                new()
                {
                    Id = uploaded[0].Id,
                    IsActive = true,
                    SortOrder = 0,
                    Translations = new List<AdminGalleryImageTranslationDto>
                    {
                        new() { Locale = "ar", AltText = "" }
                    }
                }
            }
        });
        (await _client.SendAsync(invalidActivate)).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);

        // Save with valid Arabic & English AltText -> 200
        var validActivate = new HttpRequestMessage(HttpMethod.Put, "/api/v1/admin/site/sections/gallery");
        validActivate.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        validActivate.Content = JsonContent.Create(new UpdateGallerySectionRequest
        {
            IsVisible = true,
            RowVersion = galDto.Section.RowVersion,
            Translations = galDto.Section.Translations,
            Images = new List<UpdateGalleryImageItemDto>
            {
                new()
                {
                    Id = uploaded[0].Id,
                    IsActive = true,
                    SortOrder = 0,
                    Translations = new List<AdminGalleryImageTranslationDto>
                    {
                        new() { Locale = "ar", AltText = "قاعة المعرض الرئيسية" },
                        new() { Locale = "en", AltText = "Main exhibition hall" }
                    }
                }
            }
        });
        (await _client.SendAsync(validActivate)).StatusCode.Should().Be(HttpStatusCode.OK);

        // Public sections response must include gallery item, locale fallback (tr -> en), and zero admin-only fields
        var pubTrRes = await _client.GetAsync("/api/v1/home/sections?lang=tr");
        pubTrRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var rawJson = await pubTrRes.Content.ReadAsStringAsync();
        rawJson.Should().NotContain("rowVersion");
        rawJson.Should().NotContain("lastModifiedBy");
        rawJson.Should().NotContain("isActive");
        rawJson.Should().NotContain("isFeatured");

        var pubTrDto = JsonSerializer.Deserialize<PublicHomeSectionsDto>(rawJson, JsonOptions);
        pubTrDto!.Gallery.Should().NotBeNull();
        pubTrDto.Gallery!.Items.Should().Contain(i => i.AltText == "Main exhibition hall");

        // Clean up uploaded image
        var delImg = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/admin/site/sections/gallery/images/{uploaded[0].Id}");
        delImg.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        (await _client.SendAsync(delImg)).StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task SectionsVisibility_CacheEviction_AndHeroIndependence()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Prime public sections cache (lang=ar) and hero endpoint
        var primeSections = await _client.GetFromJsonAsync<PublicHomeSectionsDto>("/api/v1/home/sections?lang=ar", JsonOptions);
        primeSections!.Services.Should().NotBeNull();

        var heroBefore = await _client.GetFromJsonAsync<PublicHeroDto>("/api/v1/site/hero?lang=ar", JsonOptions);
        heroBefore.Should().NotBeNull();

        // Hide Services section via admin PUT -> must evict home-sections cache & NOT affect hero
        var getSvc = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/site/sections/services");
        getSvc.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var svcDto = await (await _client.SendAsync(getSvc)).Content.ReadFromJsonAsync<AdminHomeServicesSectionDto>(JsonOptions);

        var hideSvc = new HttpRequestMessage(HttpMethod.Put, "/api/v1/admin/site/sections/services");
        hideSvc.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        hideSvc.Content = JsonContent.Create(new UpdateHomeServicesSectionRequest
        {
            IsVisible = false,
            RowVersion = svcDto!.Section.RowVersion,
            Translations = svcDto.Section.Translations,
            Services = svcDto.Services.Select(s => new UpdateHomeServicePlacementDto
            {
                Id = s.Id,
                ShowOnHome = s.ShowOnHome,
                HomeSortOrder = s.HomeSortOrder
            }).ToList()
        });
        var hideRes = await _client.SendAsync(hideSvc);
        hideRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var updatedSvcDto = await hideRes.Content.ReadFromJsonAsync<AdminHomeServicesSectionDto>(JsonOptions);

        // Immediately reflected on /api/v1/home/sections (cache evicted!)
        var afterHide = await _client.GetFromJsonAsync<PublicHomeSectionsDto>("/api/v1/home/sections?lang=ar", JsonOptions);
        afterHide!.Services.Should().BeNull();

        // Hero endpoint unaffected
        var heroAfter = await _client.GetFromJsonAsync<PublicHeroDto>("/api/v1/site/hero?lang=ar", JsonOptions);
        heroAfter!.TitleHighlight.Should().Be(heroBefore!.TitleHighlight);

        // Restore Services visibility
        var showSvc = new HttpRequestMessage(HttpMethod.Put, "/api/v1/admin/site/sections/services");
        showSvc.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        showSvc.Content = JsonContent.Create(new UpdateHomeServicesSectionRequest
        {
            IsVisible = true,
            RowVersion = updatedSvcDto!.Section.RowVersion,
            Translations = updatedSvcDto.Section.Translations,
            Services = updatedSvcDto.Services.Select(s => new UpdateHomeServicePlacementDto
            {
                Id = s.Id,
                ShowOnHome = s.ShowOnHome,
                HomeSortOrder = s.HomeSortOrder
            }).ToList()
        });
        (await _client.SendAsync(showSvc)).StatusCode.Should().Be(HttpStatusCode.OK);
    }
}
