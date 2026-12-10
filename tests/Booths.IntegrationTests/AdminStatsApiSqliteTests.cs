using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Constants;
using Booths.Application.Auth.Dtos;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.HomeSections.Dtos;
using Booths.Application.Sectors.Dtos;
using Booths.Application.ServicePages.Dtos;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.Statistics.Dtos;
using Booths.Application.Venues.Dtos;
using Booths.Application.VisitorServices.Dtos;
using Booths.Domain.Entities.Identity;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Data.Seed;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.IntegrationTests;

public class SqliteWebApplicationFactory : WebApplicationFactory<Program>, IDisposable
{
    private readonly SqliteConnection _connection;

    public SqliteWebApplicationFactory()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["UseInMemoryDatabase"] = "false",
                ["ConnectionStrings:DefaultConnection"] = "DataSource=:memory:",
                ["JwtSettings:Secret"] = "BoothsEnterpriseProductionGradeJwtSecretKey2026!@#$%^&*()_+",
                ["JwtSettings:Issuer"] = "BoothsApi",
                ["JwtSettings:Audience"] = "BoothsDashboard",
                ["JwtSettings:AccessTokenExpirationMinutes"] = "15",
                ["JwtSettings:RefreshTokenExpirationDays"] = "7",
                ["RateLimiting:LoginPermitLimit"] = "1000",
                ["RateLimiting:RefreshPermitLimit"] = "1000",
                ["RateLimiting:ForgotPermitLimit"] = "1000"
            });
        });

        builder.ConfigureServices(services =>
        {
            var descriptors = services.Where(d =>
                d.ServiceType == typeof(DbContextOptions<BoothsDbContext>) ||
                d.ServiceType == typeof(IDbContextOptionsConfiguration<BoothsDbContext>)).ToList();
            foreach (var d in descriptors)
            {
                services.Remove(d);
            }

            services.AddDbContext<BoothsDbContext>(ConfigureDatabase);

            var sp = services.BuildServiceProvider();
            using var scope = sp.CreateScope();
            var scoped = scope.ServiceProvider;
            var db = scoped.GetRequiredService<BoothsDbContext>();
            db.Database.EnsureCreated();

            var cfg = scoped.GetRequiredService<IConfiguration>();
            DbInitializer.SeedIdentityAsync(scoped, cfg).GetAwaiter().GetResult();

            var userManager = scoped.GetRequiredService<UserManager<ApplicationUser>>();
            CreateTestUser(userManager, "superadmin@halagroup.com", "SuperAdmin@Hala2026!", "Super Admin", AppRoles.SuperAdmin);
            CreateTestUser(userManager, "editor@halagroup.com", "Editor@Hala2026!", "Content Editor", AppRoles.Editor);
            CreateTestUser(userManager, "viewer@halagroup.com", "Viewer@Hala2026!", "System Viewer", AppRoles.Viewer);
        });
    }

    protected virtual void ConfigureDatabase(DbContextOptionsBuilder options) => options.UseSqlite(_connection);

    private static void CreateTestUser(UserManager<ApplicationUser> userManager, string email, string password, string fullName, string role)
    {
        if (userManager.FindByEmailAsync(email).GetAwaiter().GetResult() != null) return;
        var user = new ApplicationUser
        {
            FullName = fullName,
            Email = email,
            UserName = email,
            EmailConfirmed = true,
            IsActive = true,
            InviteAcceptedAtUtc = DateTime.UtcNow,
            CreatedAtUtc = DateTime.UtcNow
        };
        var res = userManager.CreateAsync(user, password).GetAwaiter().GetResult();
        if (res.Succeeded)
        {
            userManager.AddToRoleAsync(user, role).GetAwaiter().GetResult();
        }
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _connection.Dispose();
        }
    }
}

public class AdminStatsApiSqliteTests : IClassFixture<SqliteWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public AdminStatsApiSqliteTests(SqliteWebApplicationFactory factory)
    {
        _client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
    }

    private async Task<(AuthResponse Auth, string RefreshToken)> LoginAsync(string email, string password)
    {
        var res = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, password));
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var auth = (await res.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions))!;
        var setCookie = res.Headers.GetValues("Set-Cookie").First();
        var refresh = setCookie.Split(';').First(p => p.Trim().StartsWith("refreshToken=")).Trim()["refreshToken=".Length..];
        return (auth, refresh);
    }

    private static HttpRequestMessage Authed(HttpMethod method, string url, string token, object? body = null, string? ifMatch = null)
    {
        var req = new HttpRequestMessage(method, url);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (ifMatch != null) req.Headers.TryAddWithoutValidation("If-Match", ifMatch);
        if (body != null) req.Content = JsonContent.Create(body);
        return req;
    }

    [Fact]
    public async Task StatsOverview_EnforcesAuthAndAuditPermissions_AndRefreshesPermissionForExistingUsers()
    {
        // Unauthenticated -> 401
        var unauth = await _client.GetAsync("/api/v1/admin/stats/overview");
        unauth.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // Viewer: allowed Statistics.Read, denied Audit.Read (RecentActivity must be null)
        var (viewerAuth, viewerRefresh) = await LoginAsync("viewer@halagroup.com", "Viewer@Hala2026!");
        viewerAuth.User.Permissions.Should().Contain(Permissions.Statistics.Read);
        viewerAuth.User.Permissions.Should().NotContain(Permissions.Audit.Read);

        // Token refresh for existing Viewer user also yields Statistics.Read
        var refreshReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        refreshReq.Headers.Add("X-Requested-With", "XMLHttpRequest");
        refreshReq.Headers.Add("Cookie", $"refreshToken={viewerRefresh}");
        var refreshRes = await _client.SendAsync(refreshReq);
        refreshRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var refreshedAuth = (await refreshRes.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions))!;
        refreshedAuth.User.Permissions.Should().Contain(Permissions.Statistics.Read);

        var viewerStatsRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview", refreshedAuth.AccessToken));
        viewerStatsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var viewerStats = (await viewerStatsRes.Content.ReadFromJsonAsync<AdminStatsOverviewDto>(JsonOptions))!;
        viewerStats.Meta.CanViewAuditLog.Should().BeFalse();
        viewerStats.RecentActivity.Should().BeNull();

        // Editor: allowed Statistics.Read, denied Audit.Read
        var (editorAuth, _) = await LoginAsync("editor@halagroup.com", "Editor@Hala2026!");
        var editorStatsRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview", editorAuth.AccessToken));
        editorStatsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var editorStats = (await editorStatsRes.Content.ReadFromJsonAsync<AdminStatsOverviewDto>(JsonOptions))!;
        editorStats.Meta.CanViewAuditLog.Should().BeFalse();
        editorStats.RecentActivity.Should().BeNull();

        // SuperAdmin: allowed both Statistics.Read and Audit.Read
        var (adminAuth, _) = await LoginAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");
        var adminStatsRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview", adminAuth.AccessToken));
        adminStatsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var adminStats = (await adminStatsRes.Content.ReadFromJsonAsync<AdminStatsOverviewDto>(JsonOptions))!;
        adminStats.Meta.CanViewAuditLog.Should().BeTrue();
        adminStats.RecentActivity.Should().NotBeNull();
        adminStats.RecentActivity!.Count.Should().BeGreaterThan(0);
    }

    [Fact]
    public async Task StatsOverview_ValidatesYearAndTypeQueryParameters()
    {
        var (adminAuth, _) = await LoginAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");
        var token = adminAuth.AccessToken;

        (await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview?year=1999", token))).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview?year=2101", token))).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview?year=abc", token))).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview?type=0", token))).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/stats/overview?type=unknown", token))).StatusCode.Should().Be(HttpStatusCode.BadRequest);

        foreach (var valid in new[] { "", "?type=all", "?type=exhibition", "?type=1", "?type=conference", "?type=2" })
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Get, $"/api/v1/admin/stats/overview{valid}", token));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        }
    }

    [Fact]
    public async Task StatsOverview_AllWritePaths_InvalidateServerCache_AndAuditLinksReflectRecordExistence()
    {
        var (adminAuth, _) = await LoginAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");
        var token = adminAuth.AccessToken;
        var currentYear = DateTime.UtcNow.Year;
        var statsUrl = $"/api/v1/admin/stats/overview?year={currentYear}&lang=en";

        async Task<AdminStatsOverviewDto> FetchStatsAsync()
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Get, statsUrl, token));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
            return (await res.Content.ReadFromJsonAsync<AdminStatsOverviewDto>(JsonOptions))!;
        }

        async Task AssertCacheHitThenInvalidatedAsync(string actionName, Func<Task> writeAction)
        {
            var before = await FetchStatsAsync();
            var cached = await FetchStatsAsync();
            cached.Meta.GeneratedAtUtc.Should().Be(before.Meta.GeneratedAtUtc, $"expected cache hit before {actionName}");

            await Task.Delay(15);
            await writeAction();

            var after = await FetchStatsAsync();
            after.Meta.GeneratedAtUtc.Should().BeAfter(before.Meta.GeneratedAtUtc, $"expected cache invalidation after {actionName}");
        }

        // 1. Venues (Create, Update)
        Guid venueId = Guid.Empty;
        await AssertCacheHitThenInvalidatedAsync("Venue.Create", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/venues", token, new CreateVenueRequest(
                "https://venue.test", "41.0", "29.0",
                new List<VenueTranslationDto>
                {
                    new("ar", "قاعة اختبار", "عنوان", "إسطنبول", "تركيا"),
                    new("en", "Test Venue", "Address", "Istanbul", "Turkey")
                })));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            venueId = (await res.Content.ReadFromJsonAsync<VenueDto>(JsonOptions))!.Id;
        });

        await AssertCacheHitThenInvalidatedAsync("Venue.Update", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/venues/{venueId}", token, new UpdateVenueRequest(
                "https://venue.test", "41.0", "29.0",
                new List<VenueTranslationDto>
                {
                    new("ar", "قاعة محدثة", "عنوان", "إسطنبول", "تركيا"),
                    new("en", "Updated Venue", "Address", "Istanbul", "Turkey")
                })));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        // 2. Sectors (Create, Update)
        Guid sectorId = Guid.Empty;
        await AssertCacheHitThenInvalidatedAsync("Sector.Create", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/sectors", token, new CreateSectorRequest(
                null,
                new List<SectorTranslationDto>
                {
                    new("ar", "قطاع اختبار", $"sec-ar-{Guid.NewGuid():N}"),
                    new("en", "Test Sector", $"sec-en-{Guid.NewGuid():N}")
                })));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            sectorId = (await res.Content.ReadFromJsonAsync<SectorDto>(JsonOptions))!.Id;
        });

        await AssertCacheHitThenInvalidatedAsync("Sector.Update", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/sectors/{sectorId}", token, new UpdateSectorRequest(
                null,
                new List<SectorTranslationDto>
                {
                    new("ar", "قطاع محدث", $"sec-ar-u-{Guid.NewGuid():N}"),
                    new("en", "Updated Sector", $"sec-en-u-{Guid.NewGuid():N}")
                })));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        // 3. VisitorServices (Create, Update, Activate, Deactivate, Delete)
        Guid vsId = Guid.Empty;
        await AssertCacheHitThenInvalidatedAsync("VisitorService.Create", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/visitor-services", token, new CreateVisitorServiceRequest(
                $"vs-{Guid.NewGuid():N}", null, 1,
                new List<VisitorServiceTranslationDto> { new("ar", "خدمة زوار", "وصف") })));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            vsId = (await res.Content.ReadFromJsonAsync<AdminVisitorServiceDto>(JsonOptions))!.Id;
        });

        await AssertCacheHitThenInvalidatedAsync("VisitorService.Update", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/visitor-services/{vsId}", token, new UpdateVisitorServiceRequest(
                $"vs-u-{Guid.NewGuid():N}", null, 2, null,
                new List<VisitorServiceTranslationDto> { new("ar", "خدمة زوار محدثة", "وصف") })));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("VisitorService.Activate", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/visitor-services/{vsId}/activate", token));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("VisitorService.Deactivate", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/visitor-services/{vsId}/deactivate", token));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("VisitorService.Delete", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/visitor-services/{vsId}", token));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        // 4. Exhibitions (Create, Update, Publish, Archive, Delete) + verify Public equality + Audit link
        Guid expoId = Guid.Empty;
        var futureStart = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(20));
        var futureEnd = futureStart.AddDays(3);

        await AssertCacheHitThenInvalidatedAsync("Exhibition.Create", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/exhibitions", token, new CreateExhibitionRequest
            {
                Type = ExhibitionType.Exhibition,
                StartDate = futureStart,
                EndDate = futureEnd,
                TimeZoneId = "Europe/Istanbul",
                VenueId = venueId,
                SectorIds = new List<Guid> { sectorId },
                Translations = new List<AdminExhibitionTranslationDto>
                {
                    new() { Locale = "ar", Name = "معرض الكاش", Slug = $"cache-ar-{Guid.NewGuid():N}", ShortDescription = "وصف" },
                    new() { Locale = "en", Name = "Cache Expo", Slug = $"cache-en-{Guid.NewGuid():N}", ShortDescription = "Desc" }
                }
            }));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            expoId = (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        });

        await AssertCacheHitThenInvalidatedAsync("Exhibition.Update", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/exhibitions/{expoId}", token, new UpdateExhibitionRequest
            {
                StartDate = futureStart,
                EndDate = futureEnd,
                TimeZoneId = "Europe/Istanbul",
                VenueId = venueId,
                SectorIds = new List<Guid> { sectorId },
                CoverImageUrl = "/uploads/c.webp",
                Translations = new List<AdminExhibitionTranslationDto>
                {
                    new() { Locale = "ar", Name = "معرض الكاش محدث", Slug = $"cache-ar-u-{Guid.NewGuid():N}", ShortDescription = "وصف" },
                    new() { Locale = "en", Name = "Cache Expo Updated", Slug = $"cache-en-u-{Guid.NewGuid():N}", ShortDescription = "Desc" }
                }
            }));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        await AssertCacheHitThenInvalidatedAsync("Exhibition.Publish", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/exhibitions/{expoId}/publish", token));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        // Verify live equality with Public API and existing record link in RecentActivity
        var statsAfterPublish = await FetchStatsAsync();
        var publicUpcoming = await (await _client.GetAsync("/api/v1/exhibitions?type=Exhibition&temporalStatus=0&pageSize=50"))
            .Content.ReadFromJsonAsync<PagedResult<ExhibitionListDto>>(JsonOptions);
        statsAfterPublish.Kpis.Exhibitions.Upcoming.Should().Be(publicUpcoming!.TotalCount);
        statsAfterPublish.RecentActivity!.First(a => a.EventType == "ExhibitionPublished").TargetUrl.Should().Be($"/admin/exhibitions/{expoId}/edit");

        await AssertCacheHitThenInvalidatedAsync("Exhibition.Archive", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, $"/api/v1/admin/exhibitions/{expoId}/archive", token));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("Exhibition.Delete", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/exhibitions/{expoId}", token));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        // Once deleted, previous audit entries for expoId must have TargetUrl == null and RecordExists == false
        var statsAfterDelete = await FetchStatsAsync();
        statsAfterDelete.RecentActivity!.Where(a => a.EventType.StartsWith("Exhibition")).Should().OnlyContain(a => !a.RecordExists && a.TargetUrl == null);

        // Clean up Sector & Venue (tests Delete invalidation too!)
        await AssertCacheHitThenInvalidatedAsync("Sector.Delete", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/sectors/{sectorId}", token));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        await AssertCacheHitThenInvalidatedAsync("Venue.Delete", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/venues/{venueId}", token));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        // 5. ServicePages (Create, Update, Delete)
        Guid spId = Guid.Empty;
        string spVersion = string.Empty;
        await AssertCacheHitThenInvalidatedAsync("ServicePage.Create", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/pages/services", token, new SaveServicePageRequest
            {
                Slug = $"svc-{Guid.NewGuid():N}",
                IconKey = "briefcase",
                IsPublished = false,
                Translations = new List<AdminServicePageTranslationDto> { new() { Locale = "ar", Title = "صفحة خدمة" } }
            }));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            var dto = (await res.Content.ReadFromJsonAsync<AdminServicePageDetailDto>(JsonOptions))!;
            spId = dto.Id;
            spVersion = dto.RowVersion;
        });

        await AssertCacheHitThenInvalidatedAsync("ServicePage.Update", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/pages/services/{spId}", token, new SaveServicePageRequest
            {
                Slug = $"svc-u-{Guid.NewGuid():N}",
                IconKey = "briefcase",
                IsPublished = true,
                Translations = new List<AdminServicePageTranslationDto> { new() { Locale = "ar", Title = "صفحة خدمة منشورة" } }
            }, ifMatch: $"\"{spVersion}\""));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("ServicePage.Delete", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/pages/services/{spId}", token));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        // 6. Home Sections (Services, Testimonials, Gallery, Home Stats, Contact CTA)
        await AssertCacheHitThenInvalidatedAsync("HomeSections.Services", async () =>
        {
            var getRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/site/sections/services", token));
            var dto = (await getRes.Content.ReadFromJsonAsync<AdminHomeServicesSectionDto>(JsonOptions))!;
            var putRes = await _client.SendAsync(Authed(HttpMethod.Put, "/api/v1/admin/site/sections/services", token,
                new UpdateHomeServicesSectionRequest
                {
                    IsVisible = !dto.Section.IsVisible,
                    RowVersion = dto.Section.RowVersion,
                    Translations = dto.Section.Translations
                }, ifMatch: $"\"{dto.Section.RowVersion}\""));
            putRes.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("HomeSections.TestimonialsSettings", async () =>
        {
            var getRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/site/sections/testimonials", token));
            var dto = (await getRes.Content.ReadFromJsonAsync<AdminTestimonialsSectionDto>(JsonOptions))!;
            var putRes = await _client.SendAsync(Authed(HttpMethod.Put, "/api/v1/admin/site/sections/testimonials/settings", token,
                new UpdateSectionSettingsRequest
                {
                    IsVisible = !dto.Section.IsVisible,
                    RowVersion = dto.Section.RowVersion,
                    Translations = dto.Section.Translations
                }, ifMatch: $"\"{dto.Section.RowVersion}\""));
            putRes.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        Guid testimonialId = Guid.Empty;
        string testimonialRv = string.Empty;
        await AssertCacheHitThenInvalidatedAsync("HomeSections.TestimonialCreate", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/site/sections/testimonials", token,
                new UpsertTestimonialRequest
                {
                    AuthorName = "Client A",
                    IsActive = true,
                    Translations = new List<AdminTestimonialTranslationDto> { new() { Locale = "ar", Quote = "ممتاز" } }
                }));
            res.StatusCode.Should().Be(HttpStatusCode.Created);
            var dto = (await res.Content.ReadFromJsonAsync<AdminTestimonialDto>(JsonOptions))!;
            testimonialId = dto.Id;
            testimonialRv = dto.RowVersion;
        });

        await AssertCacheHitThenInvalidatedAsync("HomeSections.TestimonialUpdate", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Put, $"/api/v1/admin/site/sections/testimonials/{testimonialId}", token,
                new UpsertTestimonialRequest
                {
                    AuthorName = "Client A Edited",
                    IsActive = true,
                    RowVersion = testimonialRv,
                    Translations = new List<AdminTestimonialTranslationDto> { new() { Locale = "ar", Quote = "ممتاز جداً" } }
                }, ifMatch: $"\"{testimonialRv}\""));
            res.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("HomeSections.TestimonialReorder", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Post, "/api/v1/admin/site/sections/testimonials/reorder", token,
                new ReorderItemsRequest { OrderedIds = new List<Guid> { testimonialId } }));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        await AssertCacheHitThenInvalidatedAsync("HomeSections.TestimonialDelete", async () =>
        {
            var res = await _client.SendAsync(Authed(HttpMethod.Delete, $"/api/v1/admin/site/sections/testimonials/{testimonialId}", token));
            res.StatusCode.Should().Be(HttpStatusCode.NoContent);
        });

        await AssertCacheHitThenInvalidatedAsync("HomeSections.GalleryUpdate", async () =>
        {
            var getRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/site/sections/gallery", token));
            var dto = (await getRes.Content.ReadFromJsonAsync<AdminGallerySectionDto>(JsonOptions))!;
            var putRes = await _client.SendAsync(Authed(HttpMethod.Put, "/api/v1/admin/site/sections/gallery", token,
                new UpdateGallerySectionRequest
                {
                    IsVisible = !dto.Section.IsVisible,
                    RowVersion = dto.Section.RowVersion,
                    Translations = dto.Section.Translations
                }, ifMatch: $"\"{dto.Section.RowVersion}\""));
            putRes.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("HomeSections.StatsUpdate", async () =>
        {
            var getRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/site/sections/stats", token));
            var dto = (await getRes.Content.ReadFromJsonAsync<AdminHomeStatsSectionDto>(JsonOptions))!;
            var putRes = await _client.SendAsync(Authed(HttpMethod.Put, "/api/v1/admin/site/sections/stats", token,
                new UpdateHomeStatsSectionRequest
                {
                    IsVisible = !dto.IsVisible,
                    RowVersion = dto.RowVersion,
                    Items = dto.Items
                }, ifMatch: $"\"{dto.RowVersion}\""));
            putRes.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        await AssertCacheHitThenInvalidatedAsync("HomeSections.ContactCtaUpdate", async () =>
        {
            var getRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/v1/admin/site/sections/contact-cta", token));
            var dto = (await getRes.Content.ReadFromJsonAsync<AdminHomeContactCtaDto>(JsonOptions))!;
            var putRes = await _client.SendAsync(Authed(HttpMethod.Put, "/api/v1/admin/site/sections/contact-cta", token,
                new UpdateHomeContactCtaRequest
                {
                    IsVisible = !dto.IsVisible,
                    RowVersion = dto.RowVersion,
                    Translations = dto.Translations,
                    Benefits = dto.Benefits
                }, ifMatch: $"\"{dto.RowVersion}\""));
            putRes.StatusCode.Should().Be(HttpStatusCode.OK);
        });

        // 7. SiteSettings Update
        await AssertCacheHitThenInvalidatedAsync("SiteSettings.Update", async () =>
        {
            var getRes = await _client.SendAsync(Authed(HttpMethod.Get, "/api/admin/site-settings", token));
            var dto = (await getRes.Content.ReadFromJsonAsync<AdminSiteSettingsDto>(JsonOptions))!;
            var putRes = await _client.SendAsync(Authed(HttpMethod.Put, "/api/admin/site-settings", token,
                new UpdateSiteSettingsRequest
                {
                    WhatsAppNumber = "+905551234567",
                    RowVersion = dto.RowVersion,
                    Translations = dto.Translations,
                    SocialLinks = dto.SocialLinks
                }, ifMatch: $"\"{dto.RowVersion}\""));
            putRes.StatusCode.Should().Be(HttpStatusCode.OK);
        });
    }
}
