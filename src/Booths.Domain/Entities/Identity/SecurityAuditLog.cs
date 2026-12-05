using Booths.Domain.Common;
using Booths.Domain.Enums;

namespace Booths.Domain.Entities.Identity;

public class SecurityAuditLog : BaseEntity
{
    public Guid? UserId { get; set; }
    public string? UserEmail { get; set; }
    public SecurityEventType EventType { get; set; }
    public string IpAddress { get; set; } = string.Empty;
    public string UserAgent { get; set; } = string.Empty;
    public string? Details { get; set; }
    public DateTime TimestampUtc { get; set; } = DateTime.UtcNow;
}
