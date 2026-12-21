using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Interfaces;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Interfaces;
using Booths.Application.Exhibitions.Services;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Application.VisitorServices.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using FluentAssertions;
using FluentValidation;
using Xunit;

namespace Booths.UnitTests;

public class UpcomingExhibitionsTests
{
    private class FakeExhibitionRepository : IExhibitionRepository
    {
        public int LastRequestedCount { get; private set; }
        public void AddTranslation(ExhibitionTranslation translation) { }
        public Task<List<Exhibition>> GetPublishedForSitemapAsync(CancellationToken cancellationToken = default)
            => Task.FromResult(new List<Exhibition>());

        public Task<List<Exhibition>> GetUpcomingAsync(int count, ExhibitionType type = ExhibitionType.Exhibition, CancellationToken cancellationToken = default)
        {
            LastRequestedCount = count;

            var items = new List<Exhibition>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    StartDate = new DateOnly(2027, 1, 10),
                    EndDate = new DateOnly(2027, 1, 15),
                    TimeZoneId = "Europe/Istanbul",
                    Status = ExhibitionStatus.Published,
                    Translations = new List<ExhibitionTranslation>
                    {
                        new() { Locale = "ar", Name = "معرض التقنية الأول", Slug = "first-tech-expo-ar" },
                        new() { Locale = "en", Name = "First Tech Expo", Slug = "first-tech-expo" }
                    }
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    StartDate = new DateOnly(2027, 2, 20),
                    EndDate = new DateOnly(2027, 2, 25),
                    TimeZoneId = "Europe/Istanbul",
                    Status = ExhibitionStatus.Published,
                    Translations = new List<ExhibitionTranslation>
                    {
                        new() { Locale = "ar", Name = "معرض البناء", Slug = "build-expo-ar" },
                        new() { Locale = "en", Name = "Build Expo", Slug = "build-expo" }
                    }
                }
            };

            return Task.FromResult(items.Take(count).ToList());
        }

        public Task<PagedResult<Exhibition>> GetPublicPagedAsync(ExhibitionFilterParams filters, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<Exhibition?> GetPublicBySlugAsync(string slug, ExhibitionType type = ExhibitionType.Exhibition, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<Exhibition?> GetFeaturedAsync(ExhibitionType type = ExhibitionType.Exhibition, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<Exhibition?> GetHeroAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<PagedResult<Exhibition>> GetAdminPagedAsync(AdminExhibitionFilterParams filters, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<Exhibition?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<bool> SlugExistsAsync(string locale, string slug, Guid? excludeExhibitionId = null, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task AddAsync(Exhibition exhibition, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<List<Exhibition>> GetPublishedForFiltersAsync(ExhibitionType type = ExhibitionType.Exhibition, CancellationToken cancellationToken = default) => Task.FromResult(new List<Exhibition>());
        public void Update(Exhibition exhibition) => throw new NotImplementedException();
        public void Delete(Exhibition exhibition) => throw new NotImplementedException();
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
    }

    private class FakeVisitorServiceRepository : IVisitorServiceRepository
    {
        public Task<List<VisitorService>> GetAllAsync(bool activeOnly = false, CancellationToken cancellationToken = default) => Task.FromResult(new List<VisitorService>());
        public Task<VisitorService?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) => Task.FromResult<VisitorService?>(null);
        public Task<List<VisitorService>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken cancellationToken = default) => Task.FromResult(new List<VisitorService>());
        public Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default) => Task.FromResult(false);
        public Task<bool> IsLinkedToAnyExhibitionAsync(Guid id, CancellationToken cancellationToken = default) => Task.FromResult(false);
        public Task AddAsync(VisitorService service, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public void Update(VisitorService service) { }
        public void Delete(VisitorService service) { }
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(0);
    }

    [Theory]
    [InlineData(0, 6)]     // When count < 1, defaults to 6
    [InlineData(-5, 6)]    // When negative, defaults to 6
    [InlineData(10, 10)]   // Valid count respected
    [InlineData(50, 20)]   // When > 20, clamped to 20
    public async Task GetUpcomingExhibitionsAsync_ShouldEnforceSafeLimitBounds(int inputCount, int expectedSafeCount)
    {
        // Arrange
        var fakeRepo = new FakeExhibitionRepository();
        var service = CreateService(fakeRepo);

        // Act
        var result = await service.GetUpcomingExhibitionsAsync(inputCount, "en");

        // Assert
        fakeRepo.LastRequestedCount.Should().Be(expectedSafeCount);
    }

    [Fact]
    public async Task GetUpcomingExhibitionsAsync_ShouldMapResolvedLocaleCorrectly()
    {
        // Arrange
        var fakeRepo = new FakeExhibitionRepository();
        var service = CreateService(fakeRepo);

        // Act
        var result = await service.GetUpcomingExhibitionsAsync(6, "en");

        // Assert
        result.Should().NotBeNull();
        result.Should().HaveCount(2);
        result[0].Name.Should().Be("First Tech Expo");
        result[0].ResolvedLocale.Should().Be("en");
        result[0].TemporalStatus.Should().Be(TemporalStatus.Upcoming);
    }

    private static ExhibitionService CreateService(FakeExhibitionRepository fakeRepo) =>
        new(
            fakeRepo,
            new FakeVisitorServiceRepository(),
            new InlineValidator<CreateExhibitionRequest>(),
            new FakeHtmlSanitizerService(),
            new FakeSiteSettingsService(),
            new FakeSecurityAuditService());

    private sealed class FakeSiteSettingsService : ISiteSettingsService
    {
        public Task<PublicSiteSettingsDto> GetPublicAsync(string locale, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<AdminSiteSettingsDto> GetAdminAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<AdminSiteSettingsDto> UpdateAsync(UpdateSiteSettingsRequest request, string? ifMatchHeader, Guid? adminUserId, string? adminEmail, string ipAddress, string userAgent, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<string?> GetEffectiveWhatsAppNumberAsync(string? exhibitionWhatsAppOverride = null, CancellationToken cancellationToken = default) => Task.FromResult<string?>(null);
    }

    private sealed class FakeSecurityAuditService : ISecurityAuditService
    {
        public Task LogAsync(SecurityEventType eventType, Guid? userId, string? userEmail, string ipAddress, string userAgent, string? details = null, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class FakeHtmlSanitizerService : IHtmlSanitizerService
    {
        public string? Sanitize(string? html) => html;
    }
}
