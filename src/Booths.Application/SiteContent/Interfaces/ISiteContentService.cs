using Booths.Application.SiteContent.Dtos;

namespace Booths.Application.SiteContent.Interfaces;

public interface ISiteContentService
{
    Task<PublicHeroDto> GetPublicHeroAsync(string locale, CancellationToken cancellationToken = default);
    Task<AdminHeroDto> GetAdminHeroAsync(CancellationToken cancellationToken = default);
    Task<AdminHeroDto> UpdateHeroAsync(UpdateHeroRequest request, string? adminUser, CancellationToken cancellationToken = default);
}
