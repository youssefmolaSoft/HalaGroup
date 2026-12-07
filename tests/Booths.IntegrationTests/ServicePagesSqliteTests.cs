using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Interfaces;
using Booths.Application.ServicePages.Dtos;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Services;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;

namespace Booths.IntegrationTests;

public class ServicePagesSqliteTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly BoothsDbContext _context;
    private readonly InMemoryTestFileStorage _storage;
    private readonly ServicePagesService _service;

    public ServicePagesSqliteTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new BoothsDbContext(options);
        _context.Database.EnsureCreated();

        _storage = new InMemoryTestFileStorage();
        var imageProcessor = new ImageProcessingService(_storage);
        var audit = new NoOpAuditService();
        _service = new ServicePagesService(_context, imageProcessor, audit);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    private static byte[] CreatePngBytes(int width, int height)
    {
        using var img = new Image<Rgba32>(width, height);
        using var ms = new MemoryStream();
        img.SaveAsPng(ms);
        return ms.ToArray();
    }

    [Fact]
    public async Task DuplicateSlug_ShouldThrow_AndLookupIsCaseInsensitive()
    {
        var req = new SaveServicePageRequest
        {
            Slug = "vip-concierge",
            IconKey = "star",
            IsPublished = true,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "خدمات كبار الشخصيات" },
                new() { Locale = "en", Title = "VIP Concierge" }
            }
        };

        await _service.CreateAsync(req, null, "admin@test.com", "127.0.0.1", "xunit");

        Func<Task> dup = () => _service.CreateAsync(new SaveServicePageRequest
        {
            Slug = "VIP-CONCIERGE",
            IconKey = "star",
            Translations = req.Translations
        }, null, "admin@test.com", "127.0.0.1", "xunit");

        await dup.Should().ThrowAsync<BusinessRuleException>();

        // Case-insensitive lookup + fallback to Arabic when Turkish is missing
        var fetched = await _service.GetPublicBySlugAsync("VIP-Concierge", "tr");
        fetched.Should().NotBeNull();
        fetched!.Title.Should().Be("خدمات كبار الشخصيات");
        fetched.ResolvedLocale.Should().Be("ar");
    }

    [Fact]
    public async Task UnpublishedPage_ReturnsNull_AndSlugLockedAfterPublish()
    {
        var created = await _service.CreateAsync(new SaveServicePageRequest
        {
            Slug = "draft-service",
            IconKey = "briefcase",
            IsPublished = false,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "خدمة مسودة" }
            }
        }, null, "admin@test.com", "127.0.0.1", "xunit");

        (await _service.GetPublicBySlugAsync("draft-service", "ar")).Should().BeNull();

        // Publish it
        var published = await _service.UpdateAsync(created.Id, new SaveServicePageRequest
        {
            Slug = "draft-service",
            IconKey = "briefcase",
            IsPublished = true,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "خدمة منشورة" }
            }
        }, created.RowVersion, null, "admin@test.com", "127.0.0.1", "xunit");

        // Changing slug after publish must be rejected
        Func<Task> changeSlug = () => _service.UpdateAsync(published.Id, new SaveServicePageRequest
        {
            Slug = "renamed-slug",
            IconKey = "briefcase",
            IsPublished = true,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "خدمة منشورة" }
            }
        }, published.RowVersion, null, "admin@test.com", "127.0.0.1", "xunit");

        await changeSlug.Should().ThrowAsync<BusinessRuleException>();

        // Stale RowVersion throws PreconditionFailedException
        Func<Task> staleUpdate = () => _service.UpdateAsync(published.Id, new SaveServicePageRequest
        {
            Slug = "draft-service",
            IconKey = "briefcase",
            IsPublished = true,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "تحديث متضارب" }
            }
        }, "wrong-version", null, "admin@test.com", "127.0.0.1", "xunit");

        await staleUpdate.Should().ThrowAsync<ConcurrencyConflictException>();
    }

    [Fact]
    public async Task Exhibitions_FilterPublishedAndExcludeCompleted_OrderedOngoingThenUpcoming_AndDeleteKeepsExhibitions()
    {
        var venue = new Venue { Id = Guid.NewGuid(), CreatedAtUtc = DateTime.UtcNow };
        venue.Translations.Add(new VenueTranslation { VenueId = venue.Id, Locale = "ar", Name = "مركز اسطنبول", Address = "Istanbul Fair Center", City = "اسطنبول", Country = "تركيا" });
        _context.Venues.Add(venue);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var completedEx = new Exhibition { Id = Guid.NewGuid(), VenueId = venue.Id, StartDate = today.AddDays(-10), EndDate = today.AddDays(-5), TimeZoneId = "UTC", Status = ExhibitionStatus.Published, CreatedAtUtc = DateTime.UtcNow };
        var upcomingEx = new Exhibition { Id = Guid.NewGuid(), VenueId = venue.Id, StartDate = today.AddDays(5), EndDate = today.AddDays(10), TimeZoneId = "UTC", Status = ExhibitionStatus.Published, CreatedAtUtc = DateTime.UtcNow };
        var ongoingEx = new Exhibition { Id = Guid.NewGuid(), VenueId = venue.Id, StartDate = today.AddDays(-1), EndDate = today.AddDays(2), TimeZoneId = "UTC", Status = ExhibitionStatus.Published, CreatedAtUtc = DateTime.UtcNow };
        var draftEx = new Exhibition { Id = Guid.NewGuid(), VenueId = venue.Id, StartDate = today.AddDays(3), EndDate = today.AddDays(6), TimeZoneId = "UTC", Status = ExhibitionStatus.Draft, CreatedAtUtc = DateTime.UtcNow };

        completedEx.Translations.Add(new ExhibitionTranslation { ExhibitionId = completedEx.Id, Locale = "ar", Slug = "ex-completed", Name = "منتهي" });
        upcomingEx.Translations.Add(new ExhibitionTranslation { ExhibitionId = upcomingEx.Id, Locale = "ar", Slug = "ex-upcoming", Name = "قادم" });
        ongoingEx.Translations.Add(new ExhibitionTranslation { ExhibitionId = ongoingEx.Id, Locale = "ar", Slug = "ex-ongoing", Name = "جاري" });
        draftEx.Translations.Add(new ExhibitionTranslation { ExhibitionId = draftEx.Id, Locale = "ar", Slug = "ex-draft", Name = "مسودة" });

        _context.Exhibitions.AddRange(completedEx, upcomingEx, ongoingEx, draftEx);
        await _context.SaveChangesAsync();

        var page = await _service.CreateAsync(new SaveServicePageRequest
        {
            Slug = "ex-service",
            IconKey = "briefcase",
            IsPublished = true,
            CtaMode = ServicePageCtaMode.Contact,
            ExhibitionIds = new List<Guid> { completedEx.Id, upcomingEx.Id, ongoingEx.Id, draftEx.Id },
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "خدمة المعارض", CtaTitle = "تواصل", CtaButtonLabel = "ارسل" }
            }
        }, null, "admin@test.com", "127.0.0.1", "xunit");

        var publicPage = await _service.GetPublicBySlugAsync("ex-service", "ar");
        publicPage.Should().NotBeNull();
        publicPage!.Exhibitions.Select(e => e.Slug).Should().Equal("ex-ongoing", "ex-upcoming");
        publicPage.Cta.Should().NotBeNull();
        publicPage.Cta!.Href.Should().Be("/#newsletter");

        // Deleting service page must NOT delete exhibitions
        await _service.DeleteAsync(page.Id, null, "admin@test.com", "127.0.0.1", "xunit");
        (await _context.Exhibitions.CountAsync(e => e.Id == ongoingEx.Id || e.Id == upcomingEx.Id)).Should().Be(2);
    }

    [Fact]
    public async Task CoverImage_ValidatesMinDimensions_RequiresAltOnPublish_AndCleansUpOldFiles()
    {
        var page = await _service.CreateAsync(new SaveServicePageRequest
        {
            Slug = "cover-test",
            IconKey = "briefcase",
            IsPublished = false,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "اختبار الغلاف" }
            }
        }, null, "admin@test.com", "127.0.0.1", "xunit");

        // Reject < 1200x900
        using (var smallStream = new MemoryStream(CreatePngBytes(800, 600)))
        {
            Func<Task> smallUpload = () => _service.UploadCoverAsync(page.Id, smallStream, "small.png", null, "admin@test.com", "127.0.0.1", "xunit");
            await smallUpload.Should().ThrowAsync<BusinessRuleException>();
        }

        // Upload valid 1200x900
        UploadServiceCoverResponse firstUpload;
        using (var validStream = new MemoryStream(CreatePngBytes(1200, 900)))
        {
            firstUpload = await _service.UploadCoverAsync(page.Id, validStream, "cover1.png", null, "admin@test.com", "127.0.0.1", "xunit");
        }
        firstUpload.CoverImageWidth.Should().Be(1200);
        firstUpload.CoverImageHeight.Should().Be(900);
        _storage.SavedFiles.Should().Contain(firstUpload.CoverImageUrl);

        // Publishing without CoverImageAlt must fail
        Func<Task> publishWithoutAlt = () => _service.UpdateAsync(page.Id, new SaveServicePageRequest
        {
            Slug = "cover-test",
            IconKey = "briefcase",
            IsPublished = true,
            Translations = new List<AdminServicePageTranslationDto>
            {
                new() { Locale = "ar", Title = "اختبار الغلاف", CoverImageAlt = "" }
            }
        }, firstUpload.RowVersion, null, "admin@test.com", "127.0.0.1", "xunit");

        await publishWithoutAlt.Should().ThrowAsync<BusinessRuleException>();

        // Replace cover -> old file deleted
        UploadServiceCoverResponse secondUpload;
        using (var validStream2 = new MemoryStream(CreatePngBytes(1600, 1200)))
        {
            secondUpload = await _service.UploadCoverAsync(page.Id, validStream2, "cover2.png", null, "admin@test.com", "127.0.0.1", "xunit");
        }
        _storage.DeletedFiles.Should().Contain(firstUpload.CoverImageUrl);
        _storage.SavedFiles.Should().Contain(secondUpload.CoverImageUrl);

        // Remove cover -> second file deleted
        await _service.RemoveCoverAsync(page.Id, null, "admin@test.com", "127.0.0.1", "xunit");
        _storage.DeletedFiles.Should().Contain(secondUpload.CoverImageUrl);
    }

    private sealed class InMemoryTestFileStorage : IFileStorageService
    {
        public HashSet<string> SavedFiles { get; } = new();
        public HashSet<string> DeletedFiles { get; } = new();

        public Task<string> SaveFileAsync(Stream fileStream, string fileName, string folder, CancellationToken cancellationToken = default)
        {
            var url = $"/uploads/{folder}/{Guid.NewGuid():N}-{fileName}";
            SavedFiles.Add(url);
            return Task.FromResult(url);
        }

        public Task DeleteFileAsync(string? fileUrl, CancellationToken cancellationToken = default)
        {
            if (fileUrl != null)
            {
                DeletedFiles.Add(fileUrl);
                SavedFiles.Remove(fileUrl);
            }
            return Task.CompletedTask;
        }
    }

    private sealed class NoOpAuditService : ISecurityAuditService
    {
        public Task LogAsync(SecurityEventType eventType, Guid? userId, string? userEmail, string ipAddress, string userAgent, string? details = null, CancellationToken cancellationToken = default)
            => Task.CompletedTask;
    }
}
