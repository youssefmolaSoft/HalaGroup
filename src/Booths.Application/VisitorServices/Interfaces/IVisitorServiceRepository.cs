using Booths.Domain.Entities;

namespace Booths.Application.VisitorServices.Interfaces;

public interface IVisitorServiceRepository
{
    Task<List<VisitorService>> GetAllAsync(bool activeOnly = false, CancellationToken cancellationToken = default);
    Task<VisitorService?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<List<VisitorService>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<bool> IsLinkedToAnyExhibitionAsync(Guid id, CancellationToken cancellationToken = default);
    Task AddAsync(VisitorService service, CancellationToken cancellationToken = default);
    void Update(VisitorService service);
    void Delete(VisitorService service);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
