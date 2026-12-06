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
[Route("api/v1/auth")]
[Produces("application/json")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IValidator<LoginRequest> _loginValidator;
    private readonly IValidator<ForgotPasswordRequest> _forgotPasswordValidator;
    private readonly IValidator<ResetPasswordRequest> _resetPasswordValidator;
    private readonly IValidator<AcceptInviteRequest> _acceptInviteValidator;
    private readonly IValidator<ChangePasswordRequest> _changePasswordValidator;

    public AuthController(
        IAuthService authService,
        IValidator<LoginRequest> loginValidator,
        IValidator<ForgotPasswordRequest> forgotPasswordValidator,
        IValidator<ResetPasswordRequest> resetPasswordValidator,
        IValidator<AcceptInviteRequest> acceptInviteValidator,
        IValidator<ChangePasswordRequest> changePasswordValidator)
    {
        _authService = authService;
        _loginValidator = loginValidator;
        _forgotPasswordValidator = forgotPasswordValidator;
        _resetPasswordValidator = resetPasswordValidator;
        _acceptInviteValidator = acceptInviteValidator;
        _changePasswordValidator = changePasswordValidator;
    }

    /// <summary>
    /// Authenticate user, return access token and set HttpOnly refresh token cookie.
    /// </summary>
    [HttpPost("login")]
    [EnableRateLimiting("auth-login")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status423Locked)]
    public async Task<ActionResult<AuthResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _loginValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        var (response, rawRefreshToken) = await _authService.LoginAsync(request, ip, ua, cancellationToken);
        SetRefreshTokenCookie(rawRefreshToken);

        return Ok(response);
    }

    /// <summary>
    /// Rotate refresh token and obtain new short-lived access token.
    /// Requires HttpOnly refreshToken cookie and X-Requested-With header (Anti-CSRF).
    /// </summary>
    [HttpPost("refresh")]
    [EnableRateLimiting("auth-refresh")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponse>> Refresh(CancellationToken cancellationToken)
    {
        // 1. Anti-CSRF Check: Verify custom header
        if (!Request.Headers.TryGetValue("X-Requested-With", out var headerVal) || headerVal != "XMLHttpRequest")
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "CSRF Protection",
                Detail = "الطلب يفتقد لهيدر الأمان المطلوب (X-Requested-With: XMLHttpRequest)."
            });
        }

        // 2. Read Refresh Token from HttpOnly cookie
        if (!Request.Cookies.TryGetValue("refreshToken", out var rawRefreshToken) || string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Unauthorized",
                Detail = "رمز التجديد مفقود، يرجى تسجيل الدخول مجدداً."
            });
        }

        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        try
        {
            var (response, newRawRefreshToken) = await _authService.RefreshAsync(rawRefreshToken, ip, ua, cancellationToken);
            SetRefreshTokenCookie(newRawRefreshToken);
            return Ok(response);
        }
        catch
        {
            DeleteRefreshTokenCookie();
            throw;
        }
    }

    /// <summary>
    /// Revoke the current refresh token and clear the auth cookie.
    /// </summary>
    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        if (Request.Cookies.TryGetValue("refreshToken", out var rawRefreshToken) && !string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            var ip = GetClientIpAddress();
            var ua = GetClientUserAgent();
            await _authService.LogoutAsync(rawRefreshToken, ip, ua, cancellationToken);
        }

        DeleteRefreshTokenCookie();
        return NoContent();
    }

    /// <summary>
    /// Invalidate all active sessions for the current authenticated user across all devices.
    /// </summary>
    [HttpPost("logout-all")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> LogoutAll(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _authService.LogoutAllAsync(userId, ip, ua, cancellationToken);
        DeleteRefreshTokenCookie();
        return NoContent();
    }

    /// <summary>
    /// Get currently authenticated user profile, roles, and permissions.
    /// </summary>
    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(typeof(CurrentUserDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<CurrentUserDto>> GetCurrentUser(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var user = await _authService.GetCurrentUserAsync(userId, cancellationToken);
        return Ok(user);
    }

    /// <summary>
    /// Request password reset link (Anti-user enumeration: returns identical generic response).
    /// </summary>
    [HttpPost("forgot-password")]
    [EnableRateLimiting("auth-forgot")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ForgotPassword(
        [FromBody] ForgotPasswordRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _forgotPasswordValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _authService.ForgotPasswordAsync(request, ip, ua, cancellationToken);

        // Anti-enumeration: Generic response regardless of email existence
        return Ok(new { message = "إذا كان هذا البريد مسجلاً لدينا، فقد تم إرسال تعليمات استعادة كلمة المرور إليه." });
    }

    /// <summary>
    /// Reset password using token received via email.
    /// </summary>
    [HttpPost("reset-password")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword(
        [FromBody] ResetPasswordRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _resetPasswordValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _authService.ResetPasswordAsync(request, ip, ua, cancellationToken);
        DeleteRefreshTokenCookie();

        return Ok(new { message = "تمت إعادة تعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول." });
    }

    /// <summary>
    /// Accept administrative invite and set initial password.
    /// </summary>
    [HttpPost("accept-invite")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> AcceptInvite(
        [FromBody] AcceptInviteRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _acceptInviteValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _authService.AcceptInviteAsync(request, ip, ua, cancellationToken);
        DeleteRefreshTokenCookie();

        return Ok(new { message = "تم تفعيل الحساب وتعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول." });
    }

    /// <summary>
    /// Change password for currently authenticated user.
    /// </summary>
    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting("auth-change-password")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _changePasswordValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new FluentValidation.ValidationException(validationResult.Errors);
        }

        var userId = GetCurrentUserId();
        var currentJwtId = User.FindFirstValue(JwtRegisteredClaimNames.Jti);
        var ip = GetClientIpAddress();
        var ua = GetClientUserAgent();

        await _authService.ChangePasswordAsync(userId, request, currentJwtId, ip, ua, cancellationToken);

        return Ok(new { message = "تم تغيير كلمة المرور بنجاح وإلغاء جميع الجلسات الأخرى." });
    }

    private (bool IsCrossSiteHttps, SameSiteMode SameSite) GetRefreshCookiePolicy()
    {
        var host = HttpContext.Request.Host.Host;
        var isLocalHttp = !Request.IsHttps &&
                          (host.Equals("localhost", StringComparison.OrdinalIgnoreCase) || host == "127.0.0.1");

        // Cross-origin deployments (e.g. vercel.app -> runasp.net) require SameSite=None + Secure=true
        return isLocalHttp
            ? (false, SameSiteMode.Strict)
            : (true, SameSiteMode.None);
    }

    private void SetRefreshTokenCookie(string token)
    {
        var (secure, sameSite) = GetRefreshCookiePolicy();
        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = secure,
            SameSite = sameSite,
            Path = "/api/v1/auth/refresh",
            Expires = DateTimeOffset.UtcNow.AddDays(7)
        };

        Response.Cookies.Append("refreshToken", token, cookieOptions);
    }

    private void DeleteRefreshTokenCookie()
    {
        var (secure, sameSite) = GetRefreshCookiePolicy();
        Response.Cookies.Delete("refreshToken", new CookieOptions
        {
            Path = "/api/v1/auth/refresh",
            HttpOnly = true,
            Secure = secure,
            SameSite = sameSite
        });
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
