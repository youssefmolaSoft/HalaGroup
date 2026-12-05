using Booths.Domain.Entities;
using Booths.Domain.Enums;
using FluentAssertions;
using Xunit;

namespace Booths.UnitTests;

public class TemporalStatusTests
{
    [Fact]
    public void CalculateTemporalStatus_WhenStartDateIsInFuture_ShouldReturnUpcoming()
    {
        // Arrange
        var fixedUtc = new DateTime(2026, 11, 29, 12, 0, 0, DateTimeKind.Utc);
        var exhibition = new Exhibition
        {
            StartDate = new DateOnly(2026, 12, 1),
            EndDate = new DateOnly(2026, 12, 5),
            TimeZoneId = "Europe/Istanbul"
        };

        // Act
        var status = exhibition.CalculateTemporalStatus(fixedUtc);

        // Assert
        status.Should().Be(TemporalStatus.Upcoming);
    }

    [Fact]
    public void CalculateTemporalStatus_WhenCurrentDateIsBetweenStartAndEnd_ShouldReturnOngoing()
    {
        // Arrange
        var fixedUtc = new DateTime(2026, 12, 3, 10, 0, 0, DateTimeKind.Utc);
        var exhibition = new Exhibition
        {
            StartDate = new DateOnly(2026, 12, 1),
            EndDate = new DateOnly(2026, 12, 5),
            TimeZoneId = "Europe/Istanbul"
        };

        // Act
        var status = exhibition.CalculateTemporalStatus(fixedUtc);

        // Assert
        status.Should().Be(TemporalStatus.Ongoing);
    }

    [Fact]
    public void CalculateTemporalStatus_WhenEndDateIsInPast_ShouldReturnPast()
    {
        // Arrange
        var fixedUtc = new DateTime(2026, 12, 6, 9, 0, 0, DateTimeKind.Utc);
        var exhibition = new Exhibition
        {
            StartDate = new DateOnly(2026, 12, 1),
            EndDate = new DateOnly(2026, 12, 5),
            TimeZoneId = "Europe/Istanbul"
        };

        // Act
        var status = exhibition.CalculateTemporalStatus(fixedUtc);

        // Assert
        status.Should().Be(TemporalStatus.Past);
    }

    [Fact]
    public void CalculateTemporalStatus_AroundMidnightInDifferentTimeZones_ShouldUseLocalDay()
    {
        // Arrange: 2026-11-29 at 22:30 UTC -> in Tokyo (UTC+9) it is 2026-11-30 07:30
        var fixedUtc = new DateTime(2026, 11, 29, 22, 30, 0, DateTimeKind.Utc);
        var exhibition = new Exhibition
        {
            StartDate = new DateOnly(2026, 11, 30),
            EndDate = new DateOnly(2026, 12, 2),
            TimeZoneId = "Asia/Tokyo"
        };

        // Act
        var status = exhibition.CalculateTemporalStatus(fixedUtc);

        // Assert: In Tokyo today is already 2026-11-30, so the exhibition is Ongoing!
        status.Should().Be(TemporalStatus.Ongoing);
    }
}
