using Booths.Application.VisitorServices.Dtos;

namespace Booths.Application.VisitorServices.Interfaces;

public interface IVisitorServiceService
{
    Task<IReadOnlyList<VisitorServicePublicDto>> GetPublicVisitorServicesAsync(string? locale = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AdminVisitorServiceDto>> GetAdminVisitorServicesAsync(string? locale = null, CancellationToken cancellationToken = default);
    Task<AdminVisitorServiceDto?> GetAdminVisitorServiceByIdAsync(Guid id, string? locale = null, CancellationToken cancellationToken = default);
    Task<AdminVisitorServiceDto> CreateAsync(CreateVisitorServiceRequest request, CancellationToken cancellationToken = default);
    Task<AdminVisitorServiceDto> UpdateAsync(Guid id, UpdateVisitorServiceRequest request, CancellationToken cancellationToken = default);
    Task<AdminVisitorServiceDto> ActivateAsync(Guid id, CancellationToken cancellationToken = default);
    Task<AdminVisitorServiceDto> DeactivateAsync(Guid id, CancellationToken cancellationToken = default);
    Task ReorderAsync(ReorderVisitorServicesRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}
