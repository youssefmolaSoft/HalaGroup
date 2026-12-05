using Booths.Domain.Enums;

namespace Booths.Application.Auth.Interfaces;

public interface ISecurityAuditService
{
    Task LogAsync(
        SecurityEventType eventType,
        Guid? userId,
        string? userEmail,
        string ipAddress,
        string userAgent,
        string? details = null,
        CancellationToken cancellationToken = default);
}
