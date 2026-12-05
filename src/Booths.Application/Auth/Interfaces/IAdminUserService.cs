using Booths.Application.Auth.Dtos;
using Booths.Application.Common.Models;

namespace Booths.Application.Auth.Interfaces;

public interface IAdminUserService
{
    Task<PagedResult<UserListItemDto>> GetUsersAsync(
        int pageNumber,
        int pageSize,
        string? searchTerm,
        string? role,
        bool? isActive,
        string? status = null,
        CancellationToken cancellationToken = default);

    Task<Guid> InviteUserAsync(
        InviteUserRequest request,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task UpdateUserRoleAsync(
        Guid targetUserId,
        string newRole,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task ToggleUserStatusAsync(
        Guid targetUserId,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);

    Task ResendInviteAsync(
        Guid targetUserId,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default);
}
