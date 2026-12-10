using System.Net.Http.Headers;
using System.Net.Http.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.Sectors.Dtos;
using Booths.Application.Venues.Dtos;
using Booths.Domain.Entities;
using Booths.Domain.Entities.Identity;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.IntegrationTests;

public sealed class SearchApiTests
{
    [Fact]
    public async Task SQLite_MatchesAcrossLocalesWithoutChangingNames()
    {
        using var scenario = new SearchScenario(new SqliteWebApplicationFactory());
        await scenario.CheckLocalizedSearchAsync();
    }

    [Fact]
    public async Task SQLite_EscapesWildcardsAndEnforcesQueryCaps()
    {
        using var scenario = new SearchScenario(new SqliteWebApplicationFactory());
        await scenario.CheckWildcardAndLimitsAsync();
    }

    [Fact]
    public async Task SQLite_RefreshesSearchOnAssociationAndTranslationChanges()
    {
        using var scenario = new SearchScenario(new SqliteWebApplicationFactory());
        await scenario.CheckAssociationsAsync();
    }

    [Fact]
    public async Task SQLite_BackfillsExistingRowsWithoutChangingTheirContentOrTimestamps()
    {
        using var scenario = new SearchScenario(new SqliteWebApplicationFactory());
        await scenario.CheckBackfillAsync();
    }

    [Fact]
    public async Task SQLite_TruncatesOversizedSearchDocuments()
    {
        using var scenario = new SearchScenario(new SqliteWebApplicationFactory());
        await scenario.CheckTruncationAsync();
    }

    [SqlServerSearchFact]
    public async Task SqlServer_MatchesAcrossLocalesEscapesWildcardsAndMaintainsDocuments()
    {
        using var scenario = new SearchScenario(new SqlServerSearchFactory());
        await scenario.CheckLocalizedSearchAsync();
        await scenario.CheckWildcardAndLimitsAsync();
        await scenario.CheckAssociationsAsync();
        await scenario.CheckBackfillAsync();
        await scenario.CheckTruncationAsync();
    }

    public sealed class SqlServerSearchFactAttribute : FactAttribute
    {
        public SqlServerSearchFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(SqlServerSearchFactory.ConnectionVariable)))
                Skip = "Set BOOTHS_SEARCH_TEST_SQLSERVER to run against an isolated SQL Server test database.";
        }
    }

    private sealed class SqlServerSearchFactory : SqliteWebApplicationFactory
    {
        public const string ConnectionVariable = "BOOTHS_SEARCH_TEST_SQLSERVER";
        private readonly string _connectionString = new SqlConnectionStringBuilder(
            Environment.GetEnvironmentVariable(ConnectionVariable))
        {
            InitialCatalog = "BoothsSearchTests_" + Guid.NewGuid().ToString("N")
        }.ConnectionString;

        protected override void ConfigureDatabase(DbContextOptionsBuilder options) =>
            options.UseSqlServer(_connectionString, sql => sql.EnableRetryOnFailure());

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                using var db = new BoothsDbContext(new DbContextOptionsBuilder<BoothsDbContext>()
                    .UseSqlServer(_connectionString).Options);
                db.Database.EnsureDeleted();
            }
            base.Dispose(disposing);
        }
    }

    private sealed class SearchScenario : IDisposable
    {
        private const string PublicUrl = "/api/v1/exhibitions";
        private const string AdminUrl = "/api/v1/admin/exhibitions";
        private readonly SqliteWebApplicationFactory _factory;
        private readonly HttpClient _client;

        public SearchScenario(SqliteWebApplicationFactory factory)
        {
            _factory = factory;
            _client = factory.CreateClient();
        }

        public async Task CheckLocalizedSearchAsync()
        {
            var venue = Venue("مركز إسطنبول");
            var sector = Sector("تقنيات العرض", "istanbul-tech");
            var exhibition = Event("معرض أحمد ٢٠٢٧", venue, sector);
            exhibition.Translations.Add(new ExhibitionTranslation
            {
                Locale = "tr", Name = "Şişli Expo", Slug = "sisli-expo",
                ShortDescription = "Türkiye"
            });
            var conference = Event("معرض أحمد ٢٠٢٧", venue);
            conference.Translations.Single().Slug = "conference-ahmed";
            conference.Type = ExhibitionType.Conference;
            await SaveAsync(exhibition, conference, new ApplicationUser
            {
                UserName = "user@x.com", Email = "user@x.com", FullName = "Café Çankaya"
            });

            var result = Assert.Single(await PublicSearchAsync("احمد اسطنبول sisli 2027"));
            Assert.Equal(exhibition.Id, result.Id);
            Assert.Equal("معرض أحمد ٢٠٢٧", result.Name);
            Assert.Equal("مركز إسطنبول", result.VenueName);
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("إحمد turkiye", "q")).Id);
            Assert.Empty(await PublicSearchAsync("احمد استنبول"));
            Assert.Equal(conference.Id, Assert.Single(await PublicSearchAsync("احمد", extra: "&type=Conference")).Id);
            Assert.Empty(await PublicSearchAsync("method-not-found", extra: "&q=احمد"));
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("احمد", extra: "&city=اسطنبول&country=تركيا")).Id);

            await AuthenticateAsync();
            Assert.Equal(exhibition.Id, Assert.Single(await AdminSearchAsync("آحمد sisli تقنيات")).Id);
            Assert.Equal("مركز إسطنبول", Assert.Single((await GetAsync<PagedResult<VenueDto>>(
                "/api/v1/admin/venues/paged?search=اسطنبول&city=اسطنبول")).Items).Name);
            Assert.Equal(sector.Id, Assert.Single((await GetAsync<PagedResult<SectorDto>>(
                "/api/v1/admin/sectors/paged?search=istanbul-tech")).Items).Id);
            Assert.Equal("Café Çankaya", Assert.Single((await GetAsync<PagedResult<UserListItemDto>>(
                "/api/v1/admin/users?search=user%40x.com%20cankaya")).Items).FullName);
        }

        public async Task CheckWildcardAndLimitsAsync()
        {
            var venue = Venue();
            var literal = Event(@"Literal 100% a_b [abc] \", venue);
            var decoy = Event("Decoy 100x acb abc", venue);
            var tokenCap = Event("one two three four five six", venue);
            var lengthCap = Event(new string('x', 100), venue);
            await SaveAsync(literal, decoy, tokenCap, lengthCap);

            await AuthenticateAsync();
            foreach (var wildcard in new[] { "100%", "a_b", "[abc]", @"\" })
            {
                Assert.Equal(literal.Id, Assert.Single(await PublicSearchAsync(wildcard)).Id);
                Assert.Equal(literal.Id, Assert.Single(await AdminSearchAsync(wildcard)).Id);
            }
            Assert.Equal(tokenCap.Id, Assert.Single(await PublicSearchAsync("one two three four five six missing")).Id);
            Assert.Equal(lengthCap.Id, Assert.Single(await AdminSearchAsync(new string('x', 100) + " missing")).Id);
            Assert.Empty(await PublicSearchAsync(""));
            Assert.Empty(await PublicSearchAsync("", "q"));
            Assert.Empty(await AdminSearchAsync("  "));
            Assert.Empty(await AdminSearchAsync("?!"));
            Assert.NotEmpty((await GetAsync<PagedResult<ExhibitionListDto>>(PublicUrl)).Items);
        }

        public async Task CheckAssociationsAsync()
        {
            var oldVenue = Venue("الموقع السابق");
            var newVenue = Venue("محطة النيل");
            var originalSector = Sector("تقنية فضائية", "space-test");
            var newSector = Sector("هندسة بحرية", "marine-test");
            var exhibition = Event("معرض النخيل", oldVenue, originalSector);
            await SaveAsync(exhibition, newVenue, newSector);
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("النخيل فضائيه")).Id);
            Assert.Empty(await PublicSearchAsync("النخيل بحريه"));

            await AuthenticateAsync();
            var payload = new UpdateExhibitionRequest
            {
                VenueId = oldVenue.Id, StartDate = exhibition.StartDate, EndDate = exhibition.EndDate,
                Translations = [
                    new() { Locale = "ar", Name = "معرض النخيل", Slug = exhibition.Translations.Single().Slug },
                    new() { Locale = "en", Name = "Palm Expo", Slug = "search-association-palm" },
                    new() { Locale = "tr", Name = "Palmiye Çiçek", Slug = "search-association-tr" }
                ],
                SectorIds = [originalSector.Id, newSector.Id]
            };
            await PutAsync($"{AdminUrl}/{exhibition.Id}", payload);
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("النخيل بحريه")).Id);
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("cicek")).Id);

            payload.SectorIds = [newSector.Id];
            await PutAsync($"{AdminUrl}/{exhibition.Id}", payload);
            Assert.Empty(await PublicSearchAsync("النخيل فضائيه"));

            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("النخيل السابق")).Id);
            payload.VenueId = newVenue.Id;
            await PutAsync($"{AdminUrl}/{exhibition.Id}", payload);
            Assert.Empty(await PublicSearchAsync("النخيل السابق"));
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("النخيل النيل")).Id);

            payload.Translations[2].Name = "Palmiye Güneş";
            await PutAsync($"{AdminUrl}/{exhibition.Id}", payload);
            Assert.Empty(await PublicSearchAsync("cicek"));
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("gunes")).Id);

            await PutAsync($"/api/v1/admin/venues/{newVenue.Id}", new UpdateVenueRequest(null, null, null,
                [new("ar", "مركز الكرمة", "عنوان", "الجيزة", "مصر")]));
            Assert.Empty(await PublicSearchAsync("النخيل النيل"));
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("النخيل الكرمه الجيزه")).Id);

            await PutAsync($"/api/v1/admin/sectors/{newSector.Id}", new UpdateSectorRequest(null,
                [new("ar", "الأجهزة الدقيقة", "marine-test")]));
            Assert.Empty(await PublicSearchAsync("النخيل بحريه"));
            Assert.Equal(exhibition.Id, Assert.Single(await PublicSearchAsync("النخيل الاجهزه")).Id);
        }

        public async Task CheckBackfillAsync()
        {
            var exhibition = Event("مُؤْتَمَر أحمد", Venue());
            await SaveAsync(exhibition);
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
            var row = db.Exhibitions.Where(e => e.Id == exhibition.Id);
            var column = db.Model.FindEntityType(typeof(Exhibition))!.FindProperty("SearchText")!;
            Assert.Equal(4000, column.GetMaxLength());
            if (db.Database.IsSqlServer()) Assert.Equal("nvarchar(4000)", column.GetColumnType());
            Assert.Equal("موتمر احمد", await row.Select(e => EF.Property<string>(e, "SearchText")).SingleAsync());
            await row.ExecuteUpdateAsync(update => update.SetProperty(e => EF.Property<string>(e, "SearchText"), ""));
            Assert.Empty(await PublicSearchAsync("موتمر احمد"));
            Assert.True(await db.BackfillSearchTextAsync() >= 1);
            Assert.Equal(0, await db.BackfillSearchTextAsync());
            Assert.Equal("موتمر احمد", await row.Select(e => EF.Property<string>(e, "SearchText")).SingleAsync());
            Assert.Null(await row.Select(e => e.LastModifiedAtUtc).SingleAsync());
            var result = Assert.Single(await PublicSearchAsync("موتمر احمد", "q"));
            Assert.Equal("مُؤْتَمَر أحمد", result.Name);
        }

        public async Task CheckTruncationAsync()
        {
            var exhibition = Event("معرض سعة البحث", Venue(),
                Enumerable.Range(0, 20).Select(i => Sector(new string('ع', 250), $"long-sector-{i}")).ToArray());
            await SaveAsync(exhibition);
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
            var index = await db.Exhibitions.Where(e => e.Id == exhibition.Id)
                .Select(e => EF.Property<string>(e, "SearchText")).SingleAsync();
            Assert.Equal(4000, index.Length);
            Assert.StartsWith("معرض سعه البحث", index);
            Assert.Equal(0, await db.BackfillSearchTextAsync());
        }

        private static Exhibition Event(string name, Venue venue, params Sector[] sectors)
        {
            var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(2);
            return new Exhibition
            {
                Venue = venue, StartDate = date, EndDate = date.AddDays(2), Status = ExhibitionStatus.Published,
                Translations = [new() { Name = name, Locale = "ar", Slug = "search-" + Guid.NewGuid().ToString("N") }],
                ExhibitionSectors = sectors.Select(s => new ExhibitionSector { Sector = s }).ToList()
            };
        }

        private static Venue Venue(string? name = null) => new()
        {
            Translations = name is null ? [] : [new() { Locale = "ar", Name = name, City = "إسطنبول", Country = "تركيا", Address = "عنوان" }]
        };

        private static Sector Sector(string name, string slug) => new()
        {
            Translations = [new() { Locale = "ar", Name = name, Slug = slug }]
        };

        private async Task SaveAsync(params object[] entities)
        {
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
            db.AddRange(entities);
            await db.SaveChangesAsync();
        }

        private async Task<IReadOnlyList<ExhibitionListDto>> PublicSearchAsync(string query, string parameter = "search", string extra = "")
            => (await GetAsync<PagedResult<ExhibitionListDto>>($"{PublicUrl}?{parameter}={Uri.EscapeDataString(query)}{extra}")).Items;

        private async Task<IReadOnlyList<AdminExhibitionListDto>> AdminSearchAsync(string query)
            => (await GetAsync<PagedResult<AdminExhibitionListDto>>($"{AdminUrl}?search={Uri.EscapeDataString(query)}")).Items;

        private async Task AuthenticateAsync()
        {
            using var response = await _client.PostAsJsonAsync("/api/v1/auth/login",
                new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
            response.EnsureSuccessStatusCode();
            var auth = (await response.Content.ReadFromJsonAsync<AuthResponse>())!;
            _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        }

        private async Task<T> GetAsync<T>(string url) => (await _client.GetFromJsonAsync<T>(url))!;

        private async Task PutAsync<T>(string url, T request)
        {
            using var response = await _client.PutAsJsonAsync(url, request);
            Assert.True(response.IsSuccessStatusCode, await response.Content.ReadAsStringAsync());
        }

        public void Dispose()
        {
            _client.Dispose();
            _factory.Dispose();
        }
    }
}
