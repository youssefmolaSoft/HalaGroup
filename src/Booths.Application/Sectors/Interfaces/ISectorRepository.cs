using Booths.Domain.Entities;

namespace Booths.Application.Sectors.Interfaces;

public interface ISectorRepository
{
    Task<List<Sector>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<Sector?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task AddAsync(Sector sector, CancellationToken cancellationToken = default);
    void Update(Sector sector);
    void Delete(Sector sector);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
