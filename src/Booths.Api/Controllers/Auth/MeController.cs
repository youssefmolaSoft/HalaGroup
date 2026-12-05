using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Booths.Application.Auth.Dtos;
using Booths.Application.Auth.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Booths.Api.Controllers.Auth;

[ApiController]
[Route("api/v1/me")]
[Authorize]
[Produces("application/json")]
public class MeController : ControllerBase
{
    private readonly IMeService _meService;
    private readonly IValidator<UpdateMyProfileRequest> _profileValidator;
    private readonly IValidator<UpdateMyPreferencesRequest> _preferencesValidator;

    public MeController(
        IMeService meService,
        IValidator<UpdateMyProfileRequest> profileValidator,
        IValidator<UpdateMyPreferencesRequest> preferencesValidator)
    {
        _meService = meService;
        _profileValidator = profileValidator;
        _preferencesValidator = preferencesValidator;
    }

    [HttpPut("profile")]
    [ProducesResponseType(typeof(CurrentUserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CurrentUserDto>> UpdateProfile(
        [FromBody] UpdateMyProfileRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _profileValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var userId = GetCurrentUserId();
        var updated = await _meService.UpdateProfileAsync(
            userId,
            request,
            GetClientIpAddress(),
            GetClientUserAgent(),
            cancellationToken);

        return Ok(updated);
    }

    [HttpPost("avatar")]
    [EnableRateLimiting("me-avatar")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(AvatarUploadResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AvatarUploadResponse>> UploadAvatar(
        IFormFile? file,
        CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "No file provided",
                Detail = "يرجى اختيار صورة لرفعها.",
                Status = StatusCodes.Status400BadRequest,
                Instance = HttpContext.Request.Path
            });
        }

        var userId = GetCurrentUserId();
        await using var stream = file.OpenReadStream();
        var response = await _meService.UploadAvatarAsync(
            userId,
            stream,
            file.FileName,
            file.Length,
            GetClientIpAddress(),
            GetClientUserAgent(),
            cancellationToken);

        return Ok(response);
    }

    [HttpDelete("avatar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteAvatar(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        await _meService.DeleteAvatarAsync(
            userId,
            GetClientIpAddress(),
            GetClientUserAgent(),
            cancellationToken);

        return NoContent();
    }

    [HttpPut("preferences")]
    [ProducesResponseType(typeof(CurrentUserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CurrentUserDto>> UpdatePreferences(
        [FromBody] UpdateMyPreferencesRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _preferencesValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var userId = GetCurrentUserId();
        var updated = await _meService.UpdatePreferencesAsync(userId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpGet("sessions")]
    [ProducesResponseType(typeof(IReadOnlyList<UserSessionDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<UserSessionDto>>> GetActiveSessions(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var currentJwtId = User.FindFirstValue(JwtRegisteredClaimNames.Jti);
        var sessions = await _meService.GetActiveSessionsAsync(userId, currentJwtId, cancellationToken);
        return Ok(sessions);
    }

    [HttpDelete("sessions/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RevokeSession(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        await _meService.RevokeSessionAsync(
            userId,
            id,
            GetClientIpAddress(),
            GetClientUserAgent(),
            cancellationToken);

        return NoContent();
    }

    [HttpPost("sessions/revoke-others")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RevokeOtherSessions(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var currentJwtId = User.FindFirstValue(JwtRegisteredClaimNames.Jti);
        await _meService.RevokeOtherSessionsAsync(
            userId,
            currentJwtId,
            GetClientIpAddress(),
            GetClientUserAgent(),
            cancellationToken);

        return NoContent();
    }

    [HttpGet("activity")]
    [ProducesResponseType(typeof(IReadOnlyList<UserActivityDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<UserActivityDto>>> GetRecentActivity(
        [FromQuery] int limit = 20,
        CancellationToken cancellationToken = default)
    {
        var userId = GetCurrentUserId();
        var activity = await _meService.GetRecentActivityAsync(userId, limit, cancellationToken);
        return Ok(activity);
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
