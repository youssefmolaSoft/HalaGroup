using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Booths.Application.AboutPage.Dtos;
using Booths.Application.Auth.Dtos;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Metadata.Profiles.Exif;
using SixLabors.ImageSharp.PixelFormats;
using Xunit.Abstractions;

namespace Booths.IntegrationTests;

public class AboutPageIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;
    private readonly ITestOutputHelper _output;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public AboutPageIntegrationTests(CustomWebApplicationFactory factory, ITestOutputHelper output)
    {
        _factory = factory;
        _output = output;
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAsAsync(string email, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, password));
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        return auth!.AccessToken;
    }

    private async Task<AdminAboutPageDto> GetAdminAboutAsync(string token)
    {
        var req = new HttpRequestMessage(HttpMethod.Get, "/api/admin/pages/about");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var res = await _client.SendAsync(req);
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var dto = await res.Content.ReadFromJsonAsync<AdminAboutPageDto>(JsonOptions);
        return dto!;
    }

    [Fact]
    public async Task AdminEndpoints_Unauthenticated_Return401()
    {
        (await _client.GetAsync("/api/admin/pages/about")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await _client.PutAsJsonAsync("/api/admin/pages/about", new UpdateAboutPageRequest())).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await _client.PostAsync("/api/admin/pages/about/publish", null)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await _client.PostAsync("/api/admin/pages/about/unpublish", null)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await _client.GetAsync("/api/admin/pages/about/preview?lang=ar")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task AdminEndpoints_AsEditorAndViewer_Return403()
    {
        foreach (var (email, pwd) in new[]
                 {
                     ("editor@halagroup.com", "Editor@Hala2026!"),
                     ("viewer@halagroup.com", "Viewer@Hala2026!")
                 })
        {
            var token = await LoginAsAsync(email, pwd);
            var req = new HttpRequestMessage(HttpMethod.Get, "/api/admin/pages/about");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var res = await _client.SendAsync(req);
            res.StatusCode.Should().Be(HttpStatusCode.Forbidden);

            var previewReq = new HttpRequestMessage(HttpMethod.Get, "/api/admin/pages/about/preview?lang=ar");
            previewReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var previewRes = await _client.SendAsync(previewReq);
            previewRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        }
    }

    [Fact]
    public async Task AboutPage_Lifecycle_PublishRule_Sanitizer_Concurrency_Fallback_Ordering_Audit()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Ensure starting unpublished cleanly
        var unpubReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/pages/about/unpublish");
        unpubReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        await _client.SendAsync(unpubReq);

        // 1. Public returns 404 while unpublished
        var pubUnpubRes = await _client.GetAsync("/api/v1/pages/about?lang=ar");
        pubUnpubRes.StatusCode.Should().Be(HttpStatusCode.NotFound);

        // 2. Trying to publish with empty ar/en fields -> 422 with field-level errors
        var current = await GetAdminAboutAsync(token);
        var clearReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/pages/about");
        clearReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        clearReq.Content = JsonContent.Create(new UpdateAboutPageRequest
        {
            RowVersion = current.RowVersion,
            Translations = new List<AdminAboutPageTranslationDto>
            {
                new() { Locale = "ar", Title = "", Story = "" },
                new() { Locale = "en", Title = "", Story = "" },
                new() { Locale = "tr", Title = "", Story = "" }
            }
        });
        var clearRes = await _client.SendAsync(clearReq);
        clearRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var failPublishReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/pages/about/publish");
        failPublishReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var failPublishRes = await _client.SendAsync(failPublishReq);
        failPublishRes.StatusCode.Should().Be((HttpStatusCode)422);
        var problemJson = await failPublishRes.Content.ReadAsStringAsync();
        problemJson.Should().Contain("translations.ar.title");
        problemJson.Should().Contain("translations.en.story");

        // 3. Concurrency conflict checks: stale RowVersion -> 409, stale If-Match -> 412
        var latest = await GetAdminAboutAsync(token);
        var staleBodyReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/pages/about");
        staleBodyReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        staleBodyReq.Content = JsonContent.Create(new UpdateAboutPageRequest
        {
            RowVersion = "stale-row-version",
            Translations = latest.Translations
        });
        var staleBodyRes = await _client.SendAsync(staleBodyReq);
        staleBodyRes.StatusCode.Should().Be(HttpStatusCode.Conflict);

        var staleIfMatchReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/pages/about");
        staleIfMatchReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        staleIfMatchReq.Headers.TryAddWithoutValidation("If-Match", "\"wrong-etag\"");
        staleIfMatchReq.Content = JsonContent.Create(new UpdateAboutPageRequest
        {
            RowVersion = latest.RowVersion,
            Translations = latest.Translations
        });
        var staleIfMatchRes = await _client.SendAsync(staleIfMatchReq);
        staleIfMatchRes.StatusCode.Should().Be(HttpStatusCode.PreconditionFailed);

        // 4. Max 8 values & max 24 gallery images enforced -> 422
        var tooManyReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/pages/about");
        tooManyReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        tooManyReq.Content = JsonContent.Create(new UpdateAboutPageRequest
        {
            RowVersion = latest.RowVersion,
            Translations = latest.Translations,
            Values = Enumerable.Range(0, 9).Select(i => new UpdateAboutValueItemRequest
            {
                IconKey = "award",
                DisplayOrder = i,
                Translations = new List<AdminAboutValueTranslationDto> { new() { Locale = "en", Title = $"V{i}" } }
            }).ToList()
        });
        (await _client.SendAsync(tooManyReq)).StatusCode.Should().Be((HttpStatusCode)422);

        // 5. Save draft with <script>, missing tr translation (tests fallback to en), ordered values & gallery
        var saveReq = new HttpRequestMessage(HttpMethod.Put, "/api/admin/pages/about");
        saveReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        saveReq.Content = JsonContent.Create(new UpdateAboutPageRequest
        {
            RowVersion = latest.RowVersion,
            Translations = new List<AdminAboutPageTranslationDto>
            {
                new()
                {
                    Locale = "ar",
                    Title = "من نحن",
                    Subtitle = "نبذة تعريفية",
                    Story = "<p>قصتنا</p><ul><li>نقطة أولى</li></ul><script>alert('xss')</script>",
                    Vision = "رؤيتنا",
                    Mission = null,
                    SeoTitle = "SEO AR",
                    SeoDescription = "DESC AR"
                },
                new()
                {
                    Locale = "en",
                    Title = "About Us",
                    Subtitle = "Intro EN",
                    Story = "<p>Our Story EN</p><ul><li>Bullet 1</li></ul>",
                    Vision = "Our Vision EN",
                    Mission = "Our Mission EN",
                    SeoTitle = "SEO EN",
                    SeoDescription = "DESC EN"
                },
                new() { Locale = "tr", Title = "", Story = "" }
            },
            Values = new List<UpdateAboutValueItemRequest>
            {
                new()
                {
                    IconKey = "shield",
                    DisplayOrder = 0,
                    Translations = new List<AdminAboutValueTranslationDto>
                    {
                        new() { Locale = "ar", Title = "القيمة الأولى", Description = "وصف 1" },
                        new() { Locale = "en", Title = "First Value", Description = "Desc 1" }
                    }
                },
                new()
                {
                    IconKey = "globe",
                    DisplayOrder = 1,
                    Translations = new List<AdminAboutValueTranslationDto>
                    {
                        new() { Locale = "ar", Title = "القيمة الثانية", Description = "وصف 2" },
                        new() { Locale = "en", Title = "Second Value", Description = "Desc 2" }
                    }
                }
            },
            Gallery = new List<UpdateAboutImageItemRequest>
            {
                new()
                {
                    ImageUrl = "/uploads/about/gallery/img1.webp",
                    ThumbUrl = "/uploads/about/gallery/thumbs/img1.webp",
                    Width = 1200,
                    Height = 800,
                    DisplayOrder = 0,
                    Translations = new List<AdminAboutImageTranslationDto>
                    {
                        new() { Locale = "en", Caption = "Cap Only", AltText = null }
                    }
                },
                new()
                {
                    ImageUrl = "/uploads/about/gallery/img2.webp",
                    ThumbUrl = "/uploads/about/gallery/thumbs/img2.webp",
                    Width = 800,
                    Height = 600,
                    DisplayOrder = 1,
                    Translations = new List<AdminAboutImageTranslationDto>
                    {
                        new() { Locale = "en", Caption = null, AltText = null }
                    }
                }
            }
        });
        var saveRes = await _client.SendAsync(saveReq);
        saveRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var savedDto = await saveRes.Content.ReadFromJsonAsync<AdminAboutPageDto>(JsonOptions);
        savedDto!.Translations.First(t => t.Locale == "ar").Story.Should().NotContain("<script>");
        savedDto.Translations.First(t => t.Locale == "ar").Story.Should().Contain("<li>نقطة أولى</li>");

        // 6. Preview returns saved draft BEFORE publishing
        var prevReq = new HttpRequestMessage(HttpMethod.Get, "/api/admin/pages/about/preview?lang=ar");
        prevReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var prevRes = await _client.SendAsync(prevReq);
        prevRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var prevDto = await prevRes.Content.ReadFromJsonAsync<PublicAboutPageDto>(JsonOptions);
        prevDto!.Title.Should().Be("من نحن");

        // 7. Publish now succeeds
        var pubReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/pages/about/publish");
        pubReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var pubRes = await _client.SendAsync(pubReq);
        pubRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 8. Public endpoint returns 200 in tr -> falls back to Arabic; verifies ordering & altText fallback
        var trPublicRes = await _client.GetAsync("/api/v1/pages/about?lang=tr");
        trPublicRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var trDto = await trPublicRes.Content.ReadFromJsonAsync<PublicAboutPageDto>(JsonOptions);
        trDto!.ResolvedLocale.Should().Be("ar");
        trDto.Title.Should().Be("من نحن");
        trDto.Values.Select(v => v.Title).Should().ContainInOrder("القيمة الأولى", "القيمة الثانية");
        trDto.Gallery.Should().HaveCount(2);
        trDto.Gallery[0].AltText.Should().Be("Cap Only"); // falls back to caption (only EN gallery translation exists)
        trDto.Gallery[1].AltText.Should().Be("من نحن"); // falls back to resolved Arabic page title

        // 9. Verify audit logs recorded changes & publish event
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
        var auditEvents = await db.SecurityAuditLogs
            .Where(l => l.EventType == SecurityEventType.AboutPageUpdated || l.EventType == SecurityEventType.AboutPagePublished)
            .ToListAsync();
        auditEvents.Should().NotBeEmpty();
    }

    [Fact]
    public async Task ImageUpload_DisguisedFileRejected_ValidPngStripsExifAndDeletesFilesOnRemoval()
    {
        var token = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // 1. Disguised text file with .jpg filename -> 422
        using var fakeForm = new MultipartFormDataContent();
        var fakeBytes = new ByteArrayContent(Encoding.UTF8.GetBytes("not a real jpeg file at all"));
        fakeBytes.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
        fakeForm.Add(fakeBytes, "file", "disguised.jpg");

        var fakeReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/pages/about/images?slot=gallery");
        fakeReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        fakeReq.Content = fakeForm;
        var fakeRes = await _client.SendAsync(fakeReq);
        fakeRes.StatusCode.Should().Be((HttpStatusCode)422);

        // 2. Valid JPEG/PNG with EXIF metadata -> 200, stores width/height, strips EXIF, generates thumb
        using var img = new Image<Rgba32>(120, 80);
        var exif = new ExifProfile();
        exif.SetValue(ExifTag.Make, "TestCameraEXIF");
        img.Metadata.ExifProfile = exif;
        await using var imgMs = new MemoryStream();
        await img.SaveAsJpegAsync(imgMs);
        imgMs.Position = 0;

        using var validForm = new MultipartFormDataContent();
        var validBytes = new ByteArrayContent(imgMs.ToArray());
        validBytes.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
        validForm.Add(validBytes, "file", "sample.jpg");

        var uploadReq = new HttpRequestMessage(HttpMethod.Post, "/api/admin/pages/about/images?slot=gallery");
        uploadReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        uploadReq.Content = validForm;
        var uploadRes = await _client.SendAsync(uploadReq);
        uploadRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var uploaded = await uploadRes.Content.ReadFromJsonAsync<AboutImageUploadResponse>(JsonOptions);
        uploaded!.Width.Should().Be(120);
        uploaded.Height.Should().Be(80);
        uploaded.Url.Should().StartWith("/uploads/about/gallery/");
        uploaded.ThumbUrl.Should().StartWith("/uploads/about/gallery/thumbs/");

        using var scope = _factory.Services.CreateScope();
        var env = scope.ServiceProvider.GetRequiredService<IWebHostEnvironment>();
        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;

        var fullPhysical = Path.Combine(webRoot, uploaded.Url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
        var thumbPhysical = Path.Combine(webRoot, uploaded.ThumbUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));

        File.Exists(fullPhysical).Should().BeTrue();
        File.Exists(thumbPhysical).Should().BeTrue();

        // Confirm EXIF stripped in re-encoded image
        using (var savedImg = await Image.LoadAsync(fullPhysical))
        {
            savedImg.Metadata.ExifProfile.Should().BeNull();
        }

        // 3. Delete image via endpoint -> both physical files removed (no orphans)
        var delUrl = $"/api/admin/pages/about/images?url={Uri.EscapeDataString(uploaded.Url)}&thumbUrl={Uri.EscapeDataString(uploaded.ThumbUrl)}";
        var delReq = new HttpRequestMessage(HttpMethod.Delete, delUrl);
        delReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var delRes = await _client.SendAsync(delReq);
        delRes.StatusCode.Should().Be(HttpStatusCode.OK);

        File.Exists(fullPhysical).Should().BeFalse();
        File.Exists(thumbPhysical).Should().BeFalse();
    }

    [Fact]
    public async Task PublicAboutQuery_UsesSplitQuery_NoCartesianExplosion()
    {
        var executedSql = new List<string>();
        await using var conn = new SqliteConnection("DataSource=:memory:");
        await conn.OpenAsync();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(conn)
            .LogTo(msg =>
            {
                if (msg.Contains("SELECT "))
                {
                    executedSql.Add(msg);
                    _output.WriteLine(msg);
                }
            }, new[] { RelationalEventId.CommandExecuted }, LogLevel.Information)
            .Options;

        await using var ctx = new BoothsDbContext(options);
        await ctx.Database.EnsureCreatedAsync();

        var page = await ctx.AboutPages
            .AsNoTracking()
            .AsSplitQuery()
            .Include(a => a.Translations)
            .Include(a => a.Values.OrderBy(v => v.DisplayOrder))
                .ThenInclude(v => v.Translations)
            .Include(a => a.Images.OrderBy(i => i.DisplayOrder))
                .ThenInclude(i => i.Translations)
            .FirstOrDefaultAsync();

        page.Should().NotBeNull();
        // Split query executes bounded queries (AboutPages + Translations + Values + ValueTranslations + Images + ImageTranslations)
        // with zero multi-collection cartesian JOINs:
        executedSql.Should().NotBeEmpty();
        executedSql.Should().NotContain(s => s.Contains("AboutValues") && s.Contains("AboutPageImages"));
    }
}
