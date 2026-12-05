using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Booths.IntegrationTests;

public class VisitorServicesSqliteConstraintTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly BoothsDbContext _context;

    public VisitorServicesSqliteConstraintTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new BoothsDbContext(options);
        _context.Database.EnsureCreated();
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    [Fact]
    public async Task DuplicateSlug_EnforcesUniqueIndex_ThrowsDbUpdateException()
    {
        var svc1 = new VisitorService
        {
            Id = Guid.NewGuid(),
            Slug = "unique-airport-pickup",
            DisplayOrder = 1,
            IsActive = true
        };
        var svc2 = new VisitorService
        {
            Id = Guid.NewGuid(),
            Slug = "unique-airport-pickup",
            DisplayOrder = 2,
            IsActive = false
        };

        await _context.VisitorServices.AddAsync(svc1);
        await _context.SaveChangesAsync();

        await _context.VisitorServices.AddAsync(svc2);
        var act = async () => await _context.SaveChangesAsync();

        await act.Should().ThrowAsync<DbUpdateException>();
    }

    [Fact]
    public async Task DuplicateTranslationLocaleForSameService_EnforcesUniqueCompositeIndex_ThrowsDbUpdateException()
    {
        var svc = new VisitorService
        {
            Id = Guid.NewGuid(),
            Slug = "hotel-stay",
            DisplayOrder = 1,
            IsActive = true,
            Translations = new List<VisitorServiceTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "Hotel Stay" },
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "Duplicate EN" }
            }
        };

        await _context.VisitorServices.AddAsync(svc);
        var act = async () => await _context.SaveChangesAsync();

        await act.Should().ThrowAsync<DbUpdateException>();
    }

    [Fact]
    public async Task DeleteVisitorService_WhenLinkedToExhibition_EnforcesFkRestrict_ThrowsDbUpdateException()
    {
        var venue = new Venue
        {
            Id = Guid.NewGuid(),
            Translations = new List<VenueTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "Expo Center", Address = "Addr", City = "Istanbul", Country = "Turkey" }
            }
        };

        var svc = new VisitorService
        {
            Id = Guid.NewGuid(),
            Slug = "b2b-linked-restrict",
            DisplayOrder = 1,
            IsActive = true,
            Translations = new List<VisitorServiceTranslation>
            {
                new() { Id = Guid.NewGuid(), Locale = "en", Name = "B2B Meetings" }
            }
        };

        var expo = new Exhibition
        {
            Id = Guid.NewGuid(),
            StartDate = new DateOnly(2027, 5, 1),
            EndDate = new DateOnly(2027, 5, 4),
            TimeZoneId = "Europe/Istanbul",
            Status = ExhibitionStatus.Published,
            VenueId = venue.Id,
            ExhibitionVisitorServices = new List<ExhibitionVisitorService>
            {
                new() { VisitorServiceId = svc.Id }
            }
        };

        await _context.Venues.AddAsync(venue);
        await _context.VisitorServices.AddAsync(svc);
        await _context.Exhibitions.AddAsync(expo);
        await _context.SaveChangesAsync();

        // Attempt raw SQL DELETE bypassing application guard & EF ChangeTracker -> SQLite FK Restrict must block it
        var act = async () => await _context.VisitorServices.Where(s => s.Id == svc.Id).ExecuteDeleteAsync();
        await act.Should().ThrowAsync<SqliteException>();

        // Verify deleting the Exhibition cascades the join row cleanly without deleting VisitorService
        _context.ChangeTracker.Clear();
        var trackedExpo = await _context.Exhibitions.FirstAsync(e => e.Id == expo.Id);
        _context.Exhibitions.Remove(trackedExpo);
        await _context.SaveChangesAsync();

        (await _context.ExhibitionVisitorServices.CountAsync()).Should().Be(0);
        (await _context.VisitorServices.AnyAsync(s => s.Id == svc.Id)).Should().BeTrue();
    }
}
