using Booths.Application.Statistics.Dtos;
using Booths.Domain.Enums;

namespace Booths.Application.Statistics.Interfaces;

public interface IAdminStatisticsService
{
    Task<AdminStatsOverviewDto> GetOverviewAsync(
        int? year,
        ExhibitionType? typeFilter,
        string locale,
        bool includeAuditLog,
        CancellationToken cancellationToken = default);
}
