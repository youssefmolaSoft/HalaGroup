using Booths.Application.Auth.Interfaces;
using Booths.Application.HomeSections.Dtos;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Services;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Booths.IntegrationTests;

public class HomeSectionsSqliteTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly BoothsDbContext _context;
    private readonly HomeSectionsService _service;

    public HomeSectionsSqliteTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new BoothsDbContext(options);
        _context.Database.EnsureCreated();

        var audit = new FakeAuditService();
        var siteSettings = new SiteSettingsService(_context, audit);
        _service = new HomeSectionsService(_context, siteSettings, audit);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    [Fact]
    public async Task RealSqlite_FeaturedTestimonialTransaction_KeepsAtMostOneFeatured()
    {
        var first = await _service.CreateTestimonialAsync(new UpsertTestimonialRequest
        {
            AuthorName = "First Partner",
            IsActive = true,
            IsFeatured = true,
            SortOrder = 0,
            Translations = new List<AdminTestimonialTranslationDto>
            {
                new() { Locale = "ar", Quote = "أول رأي" },
                new() { Locale = "en", Quote = "First quote" }
            }
        }, null, "admin@test.com", "127.0.0.1", "xunit");

        var second = await _service.CreateTestimonialAsync(new UpsertTestimonialRequest
        {
            AuthorName = "Second Partner",
            IsActive = true,
            IsFeatured = true,
            SortOrder = 1,
            Translations = new List<AdminTestimonialTranslationDto>
            {
                new() { Locale = "ar", Quote = "ثاني رأي" }
            }
        }, null, "admin@test.com", "127.0.0.1", "xunit");

        var featuredList = await _context.Testimonials.AsNoTracking().Where(t => t.IsFeatured).ToListAsync();
        featuredList.Should().HaveCount(1);
        featuredList[0].Id.Should().Be(second.Id);

        var firstReloaded = await _context.Testimonials.AsNoTracking().FirstAsync(t => t.Id == first.Id);
        firstReloaded.IsFeatured.Should().BeFalse();

        // Update first back to featured -> atomically clears second inside SQLite transaction
        await _service.UpdateTestimonialAsync(first.Id, new UpsertTestimonialRequest
        {
            AuthorName = "First Partner",
            IsActive = true,
            IsFeatured = true,
            SortOrder = 0,
            RowVersion = firstReloaded.RowVersion,
            Translations = first.Translations
        }, null, null, "admin@test.com", "127.0.0.1", "xunit");

        var featuredAfter = await _context.Testimonials.AsNoTracking().Where(t => t.IsFeatured).ToListAsync();
        featuredAfter.Should().HaveCount(1);
        featuredAfter[0].Id.Should().Be(first.Id);
    }

    private sealed class FakeAuditService : ISecurityAuditService
    {
        public Task LogAsync(SecurityEventType eventType, Guid? userId, string? userEmail, string ipAddress, string userAgent, string? details = null, CancellationToken cancellationToken = default)
            => Task.CompletedTask;
    }
}
