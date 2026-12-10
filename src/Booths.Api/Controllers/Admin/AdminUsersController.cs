using System.Security.Claims;
using Booths.Api.Extensions;
using Booths.Application.Auth.Constants;
using Booths.Application.Auth.Dtos;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Models;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/users")]
[Produces("application/json")]
public class AdminUsersController : ControllerBase
{
    private readonly IAdminUserService _adminUserService;
    private readonly IValidator<InviteUserRequest> _inviteValidator;
    private readonly IValidator<UpdateUserRoleRequest> _roleValidator;

    public AdminUsersController(
        IAdminUserService adminUserService,
        IValidator<InviteUserRequest> inviteValidator,
        IValidator<UpdateUserRoleRequest> roleValidator)
    {
        _adminUserService = adminUserService;
        _inviteValidator = inviteValidator;
        _roleValidator = roleValidator;
    }

    /// <summary>
    /// List users with pagination, role, and search filters.
    /// </summary>
    [HttpGet]
    [Authorize(Policy = Permissions.Users.Read)]
    [ProducesResponseType(typeof(PagedResult<UserListItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<UserListItemDto>>> GetUsers(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? search = null,
        [FromQuery] string? role = null,
        [FromQuery] bool? isActive = null,
        [FromQuery] string? status = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _adminUserService.GetUsersAsync(pageNumber, pageSize, Request.Query.ReadSearch() ?? search, role, isActive, status, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Invite a new user to the dashboard and email setup link.
    /// </summary>
    [HttpPost("invite")]
    [Authorize(Policy = Permissions.Users.Manage)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> InviteUser(
        [FromBody] InviteUserRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _inviteValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var adminId = GetCurrentUserId();
        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        var userId = await _adminUserService.InviteUserAsync(request, adminId, ip, ua, cancellationToken);
        var msg = string.IsNullOrWhiteSpace(request.Password) ? "تم إرسال الدعوة بنجاح." : "تم إنشاء المستخدم بنجاح.";
        return StatusCode(StatusCodes.Status201Created, new { id = userId, message = msg });
    }

    /// <summary>
    /// Change the role of an existing user (revokes all active sessions).
    /// </summary>
    [HttpPut("{id:guid}/role")]
    [Authorize(Policy = Permissions.Users.Manage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateRole(
        [FromRoute] Guid id,
        [FromBody] UpdateUserRoleRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _roleValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var adminId = GetCurrentUserId();
        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _adminUserService.UpdateUserRoleAsync(id, request.Role, adminId, ip, ua, cancellationToken);
        return Ok(new { message = "تم تعديل دور المستخدم بنجاح وإلغاء جلساته السابقة فوراً." });
    }

    /// <summary>
    /// Toggle user status between active and deactivated (deactivation revokes all sessions).
    /// </summary>
    [HttpPost("{id:guid}/toggle-status")]
    [Authorize(Policy = Permissions.Users.Manage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ToggleStatus(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var adminId = GetCurrentUserId();
        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _adminUserService.ToggleUserStatusAsync(id, adminId, ip, ua, cancellationToken);
        return Ok(new { message = "تم تعديل حالة المستخدم بنجاح." });
    }

    /// <summary>
    /// Resend invite link to an invited user who hasn't accepted yet.
    /// </summary>
    [HttpPost("{id:guid}/resend-invite")]
    [Authorize(Policy = Permissions.Users.Manage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ResendInvite(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var adminId = GetCurrentUserId();
        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _adminUserService.ResendInviteAsync(id, adminId, ip, ua, cancellationToken);
        return Ok(new { message = "تمت إعادة إرسال رابط الدعوة بنجاح." });
    }

    private Guid GetCurrentUserId()
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (Guid.TryParse(idClaim, out var guid))
        {
            return guid;
        }

        throw new UnauthorizedAccessException("معرف المستخدم غير صالح أو مفقود من التوكن.");
    }

    private string GetClientIpAddress()
    {
        return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
    }

    private string GetClientUserAgent()
    {
        return Request.Headers.UserAgent.ToString();
    }
}
