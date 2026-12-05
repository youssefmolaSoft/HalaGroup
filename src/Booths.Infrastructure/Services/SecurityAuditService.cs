using Booths.Application.Auth.Interfaces;
using Booths.Domain.Entities.Identity;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.Extensions.Logging;

namespace Booths.Infrastructure.Services;

public class SecurityAuditService : ISecurityAuditService
{
    private readonly BoothsDbContext _dbContext;
    private readonly ILogger<SecurityAuditService> _logger;

    public SecurityAuditService(BoothsDbContext dbContext, ILogger<SecurityAuditService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task LogAsync(
        SecurityEventType eventType,
        Guid? userId,
        string? userEmail,
        string ipAddress,
        string userAgent,
        string? details = null,
        CancellationToken cancellationToken = default)
    {
        var log = new SecurityAuditLog
        {
            UserId = userId,
            UserEmail = userEmail,
            EventType = eventType,
            IpAddress = ipAddress,
            UserAgent = userAgent,
            Details = details,
            TimestampUtc = DateTime.UtcNow
        };

        _dbContext.SecurityAuditLogs.Add(log);
        await _dbContext.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Security Event: {EventType} | User: {UserEmail} ({UserId}) | IP: {IpAddress}",
            eventType,
            userEmail ?? "Anonymous",
            userId?.ToString() ?? "N/A",
            ipAddress);
    }
}
