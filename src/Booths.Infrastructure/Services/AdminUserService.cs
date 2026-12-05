using Booths.Application.Auth.Constants;
using Booths.Application.Auth.Dtos;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Interfaces;
using Booths.Application.Common.Models;
using Booths.Domain.Entities.Identity;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public class AdminUserService : IAdminUserService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<ApplicationRole> _roleManager;
    private readonly BoothsDbContext _context;
    private readonly ITokenService _tokenService;
    private readonly ISecurityAuditService _auditService;
    private readonly IEmailSender _emailSender;

    public AdminUserService(
        UserManager<ApplicationUser> userManager,
        RoleManager<ApplicationRole> roleManager,
        BoothsDbContext context,
        ITokenService tokenService,
        ISecurityAuditService auditService,
        IEmailSender emailSender)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _context = context;
        _tokenService = tokenService;
        _auditService = auditService;
        _emailSender = emailSender;
    }

    public async Task<PagedResult<UserListItemDto>> GetUsersAsync(
        int pageNumber,
        int pageSize,
        string? searchTerm,
        string? role,
        bool? isActive,
        string? status = null,
        CancellationToken cancellationToken = default)
    {
        pageNumber = pageNumber <= 0 ? 1 : pageNumber;
        pageSize = pageSize <= 0 ? 10 : pageSize;

        var query = _userManager.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.Trim().ToLower();
            query = query.Where(u => u.FullName.ToLower().Contains(term) || (u.Email != null && u.Email.ToLower().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            switch (status.Trim().ToLowerInvariant())
            {
                case "active":
                    query = query.Where(u => u.IsActive && u.InviteAcceptedAtUtc != null);
                    break;
                case "pending":
                    query = query.Where(u => u.IsActive && u.InviteAcceptedAtUtc == null);
                    break;
                case "inactive":
                    query = query.Where(u => !u.IsActive);
                    break;
            }
        }
        else if (isActive.HasValue)
        {
            query = query.Where(u => u.IsActive == isActive.Value);
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            var normalizedRole = role.Trim().ToUpperInvariant();
            query = query.Where(u => _context.UserRoles.Any(ur =>
                ur.UserId == u.Id &&
                _context.Roles.Any(r => r.Id == ur.RoleId && r.NormalizedName == normalizedRole)));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var users = await query
            .OrderByDescending(u => u.CreatedAtUtc)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                Email = u.Email ?? string.Empty,
                u.IsActive,
                u.InvitedAtUtc,
                u.InviteAcceptedAtUtc,
                u.CreatedAtUtc,
                u.AvatarUrl,
                u.AvatarThumbnailUrl
            })
            .ToListAsync(cancellationToken);

        var userIds = users.Select(u => u.Id).ToList();
        var userRolesLookup = await (
            from ur in _context.UserRoles.AsNoTracking()
            join r in _context.Roles.AsNoTracking() on ur.RoleId equals r.Id
            where userIds.Contains(ur.UserId)
            select new { ur.UserId, RoleName = r.Name }
        ).ToListAsync(cancellationToken);

        var rolesByUserId = userRolesLookup
            .GroupBy(x => x.UserId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(x => x.RoleName).FirstOrDefault(n => !string.IsNullOrEmpty(n)) ?? "Viewer");

        var list = users.Select(user => new UserListItemDto(
            user.Id,
            user.FullName,
            user.Email,
            rolesByUserId.GetValueOrDefault(user.Id, "Viewer"),
            user.IsActive,
            user.InvitedAtUtc,
            user.InviteAcceptedAtUtc,
            user.CreatedAtUtc,
            user.AvatarUrl,
            user.AvatarThumbnailUrl
        )).ToList();

        return new PagedResult<UserListItemDto>(list, totalCount, pageNumber, pageSize);
    }

    public async Task<Guid> InviteUserAsync(
        InviteUserRequest request,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var existingUser = await _userManager.FindByEmailAsync(request.Email);
        if (existingUser != null)
        {
            throw new BusinessRuleException("البريد الإلكتروني مسجل مسبقاً في النظام");
        }

        if (!AppRoles.AllRoles.Contains(request.Role))
        {
            throw new BusinessRuleException("الدور المحدد غير صالح");
        }

        var hasDirectPassword = !string.IsNullOrWhiteSpace(request.Password);
        var now = DateTime.UtcNow;

        var user = new ApplicationUser
        {
            FullName = request.FullName,
            Email = request.Email,
            UserName = request.Email,
            IsActive = true,
            EmailConfirmed = hasDirectPassword,
            InvitedAtUtc = hasDirectPassword ? null : now,
            InviteAcceptedAtUtc = hasDirectPassword ? now : null,
            CreatedByAdminId = adminId,
            CreatedAtUtc = now
        };

        var result = hasDirectPassword
            ? await _userManager.CreateAsync(user, request.Password!)
            : await _userManager.CreateAsync(user);
        if (!result.Succeeded)
        {
            var errors = string.Join(", ", result.Errors.Select(e => e.Description));
            throw new BusinessRuleException($"تعذر إنشاء المستخدم: {errors}");
        }

        await _userManager.AddToRoleAsync(user, request.Role);

        if (!hasDirectPassword)
        {
            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var inviteLink = $"http://localhost:3000/admin/accept-invite?email={Uri.EscapeDataString(user.Email)}&token={Uri.EscapeDataString(token)}";

            await _emailSender.SendEmailAsync(
                user.Email,
                "دعوة للانضمام إلى لوحة تحكم منصة المعارض",
                $"<p>مرحباً {user.FullName}،</p><p>لقد تمت دعوتك للانضمام إلى لوحة تحكم منصة المعارض بدور <strong>{request.Role}</strong>.</p><p>يرجى النقر على الرابط التالي لتعيين كلمة المرور وتفعيل حسابك:</p><p><a href='{inviteLink}'>{inviteLink}</a></p>",
                cancellationToken);
        }

        await _auditService.LogAsync(
            SecurityEventType.UserInvited,
            user.Id,
            user.Email,
            ipAddress,
            userAgent,
            hasDirectPassword
                ? $"User created directly by admin {adminId} with role {request.Role}"
                : $"User invited by admin {adminId} with role {request.Role}",
            cancellationToken);

        return user.Id;
    }

    public async Task UpdateUserRoleAsync(
        Guid targetUserId,
        string newRole,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        if (!AppRoles.AllRoles.Contains(newRole))
        {
            throw new BusinessRuleException("الدور المحدد غير صالح");
        }

        var targetUser = await _userManager.FindByIdAsync(targetUserId.ToString());
        if (targetUser == null)
        {
            throw new NotFoundException("User", targetUserId);
        }

        var currentRoles = await _userManager.GetRolesAsync(targetUser);
        await _userManager.RemoveFromRolesAsync(targetUser, currentRoles);
        await _userManager.AddToRoleAsync(targetUser, newRole);

        // Revoke all existing sessions and refresh tokens on role change
        await _tokenService.RevokeAllUserTokensAsync(targetUserId, $"Role changed to {newRole} by admin {adminId}", cancellationToken);
        await _userManager.UpdateSecurityStampAsync(targetUser);

        await _auditService.LogAsync(
            SecurityEventType.RoleChanged,
            targetUserId,
            targetUser.Email,
            ipAddress,
            userAgent,
            $"Role changed from [{string.Join(", ", currentRoles)}] to [{newRole}] by admin {adminId}",
            cancellationToken);
    }

    public async Task ToggleUserStatusAsync(
        Guid targetUserId,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        if (targetUserId == adminId)
        {
            throw new BusinessRuleException("لا يمكنك تعديل حالة تفعيل حسابك الشخصي");
        }

        var targetUser = await _userManager.FindByIdAsync(targetUserId.ToString());
        if (targetUser == null)
        {
            throw new NotFoundException("User", targetUserId);
        }

        targetUser.IsActive = !targetUser.IsActive;

        if (!targetUser.IsActive)
        {
            // Revoke all sessions immediately upon deactivation
            await _tokenService.RevokeAllUserTokensAsync(targetUserId, $"Account deactivated by admin {adminId}", cancellationToken);
            await _userManager.UpdateSecurityStampAsync(targetUser);
        }

        await _userManager.UpdateAsync(targetUser);

        var eventType = targetUser.IsActive ? SecurityEventType.UserActivated : SecurityEventType.UserDeactivated;
        await _auditService.LogAsync(
            eventType,
            targetUserId,
            targetUser.Email,
            ipAddress,
            userAgent,
            $"User active status toggled to {targetUser.IsActive} by admin {adminId}",
            cancellationToken);
    }

    public async Task ResendInviteAsync(
        Guid targetUserId,
        Guid adminId,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var targetUser = await _userManager.FindByIdAsync(targetUserId.ToString());
        if (targetUser == null)
        {
            throw new NotFoundException("User", targetUserId);
        }

        if (targetUser.InviteAcceptedAtUtc != null)
        {
            throw new BusinessRuleException("المستخدم قام بقبول الدعوة وتفعيل حسابه بالفعل");
        }

        var token = await _userManager.GeneratePasswordResetTokenAsync(targetUser);
        var inviteLink = $"http://localhost:3000/admin/accept-invite?email={Uri.EscapeDataString(targetUser.Email!)}&token={Uri.EscapeDataString(token)}";

        await _emailSender.SendEmailAsync(
            targetUser.Email!,
            "تذكير: دعوة للانضمام إلى لوحة تحكم منصة المعارض",
            $"<p>مرحباً {targetUser.FullName}،</p><p>هذا تذكير برابط تفعيل حسابك في لوحة تحكم منصة المعارض:</p><p><a href='{inviteLink}'>{inviteLink}</a></p>",
            cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.UserInvited,
            targetUserId,
            targetUser.Email,
            ipAddress,
            userAgent,
            $"Invite resent by admin {adminId}",
            cancellationToken);
    }
}
