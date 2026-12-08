using Booths.Domain.Common;
using Booths.Domain.Enums;

namespace Booths.Domain.Entities;

public class Exhibition : AuditableEntity
{
    public ExhibitionType Type { get; set; } = ExhibitionType.Exhibition;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string TimeZoneId { get; set; } = "Europe/Istanbul";
    public string? OpeningHours { get; set; }
    public int? EditionNumber { get; set; }
    public ExhibitionStatus Status { get; set; } = ExhibitionStatus.Draft;
    public bool IsFeatured { get; set; }

    public Guid VenueId { get; set; }
    public Venue Venue { get; set; } = null!;

    public string? CoverImageUrl { get; set; }
    public List<string> Gallery { get; set; } = new();
    public string? BrochureUrl { get; set; }
    public string? OfficialWebsiteUrl { get; set; }
    public string? OrganizerName { get; set; }

    // Internal admin-only contact (never exposed on public endpoints)
    public string? ContactPersonName { get; set; }
    public string? ContactPhone { get; set; }

    // Optional per-exhibition public WhatsApp registration override (digits only with country code; falls back to SiteSettings.WhatsAppNumber)
    public string? RegistrationWhatsAppNumber { get; set; }

    public ICollection<ExhibitionTranslation> Translations { get; set; } = new List<ExhibitionTranslation>();
    public ICollection<ExhibitionSector> ExhibitionSectors { get; set; } = new List<ExhibitionSector>();
    public ICollection<ExhibitionVisitorService> ExhibitionVisitorServices { get; set; } = new List<ExhibitionVisitorService>();

    public TemporalStatus CalculateTemporalStatus(DateTime? utcNow = null) =>
        CalculateTemporalStatus(StartDate, EndDate, TimeZoneId, utcNow);

    public static TemporalStatus CalculateTemporalStatus(
        DateOnly startDate,
        DateOnly endDate,
        string? timeZoneId,
        DateTime? utcNow = null)
    {
        var today = GetLocalToday(timeZoneId, utcNow);

        if (today < startDate)
        {
            return TemporalStatus.Upcoming;
        }

        if (today > endDate)
        {
            return TemporalStatus.Past;
        }

        return TemporalStatus.Ongoing;
    }

    public static DateOnly GetLocalToday(string? timeZoneId, DateTime? utcNow = null)
    {
        var now = utcNow ?? DateTime.UtcNow;
        var tz = ResolveTimeZone(timeZoneId);
        var localDateTime = TimeZoneInfo.ConvertTimeFromUtc(now, tz);
        return DateOnly.FromDateTime(localDateTime);
    }

    private static TimeZoneInfo ResolveTimeZone(string? timeZoneId)
    {
        if (!string.IsNullOrWhiteSpace(timeZoneId))
        {
            try
            {
                return TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
            }
            catch (Exception)
            {
                // Fallback below
            }
        }

        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Istanbul");
        }
        catch (Exception)
        {
            return TimeZoneInfo.Utc;
        }
    }
}
