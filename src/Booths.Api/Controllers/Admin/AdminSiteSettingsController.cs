using System.Security.Claims;
using Booths.Application.Auth.Constants;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Application.Statistics.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/site-settings")]
[Authorize(Policy = Permissions.SiteSettings.Manage)]
[Produces("application/json")]
public class AdminSiteSettingsController : ControllerBase
{
    private readonly ISiteSettingsService _siteSettingsService;
    private readonly IValidator<UpdateSiteSettingsRequest> _validator;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;

    public AdminSiteSettingsController(
        ISiteSettingsService siteSettingsService,
        IValidator<UpdateSiteSettingsRequest> validator,
        IOutputCacheStore outputCache,
        IStatsCache statsCache)
    {
        _siteSettingsService = siteSettingsService;
        _validator = validator;
        _outputCache = outputCache;
        _statsCache = statsCache;
    }

    [HttpGet]
    [ProducesResponseType(typeof(AdminSiteSettingsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminSiteSettingsDto>> Get(CancellationToken cancellationToken)
    {
        var dto = await _siteSettingsService.GetAdminAsync(cancellationToken);
        Response.Headers.ETag = $"\"{dto.RowVersion}\"";
        return Ok(dto);
    }

    [HttpPut]
    [ProducesResponseType(typeof(AdminSiteSettingsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status412PreconditionFailed)]
    public async Task<ActionResult<AdminSiteSettingsDto>> Update(
        [FromBody] UpdateSiteSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(e => ToCamelCasePath(e.PropertyName))
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());

            return UnprocessableEntity(new ValidationProblemDetails(errors)
            {
                Title = "Validation Failed",
                Detail = "يرجى تصحيح أخطاء التحقق في الحقول التالية.",
                Status = StatusCodes.Status422UnprocessableEntity,
                Instance = HttpContext.Request.Path
            });
        }

        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        Guid? userId = Guid.TryParse(idStr, out var parsed) ? parsed : null;
        var email = User.FindFirstValue(ClaimTypes.Email) ?? User.Identity?.Name;
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var ua = Request.Headers.UserAgent.ToString();
        if (string.IsNullOrWhiteSpace(ua)) ua = "unknown";

        var ifMatch = Request.Headers.IfMatch.FirstOrDefault();

        var updated = await _siteSettingsService.UpdateAsync(
            request, ifMatch, userId, email, ip, ua, cancellationToken);

        await _outputCache.EvictByTagAsync("site-settings", cancellationToken);
        await _outputCache.EvictByTagAsync("home-cta", cancellationToken);
        await _outputCache.EvictByTagAsync("home-sections", cancellationToken);
        await _outputCache.EvictByTagAsync("exhibitions", cancellationToken);
        await _outputCache.EvictByTagAsync("conferences", cancellationToken);
        _statsCache.InvalidateTags(StatsCacheTags.SiteSettings, StatsCacheTags.Audit);
        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    private static string ToCamelCasePath(string propertyName)
    {
        if (string.IsNullOrEmpty(propertyName)) return propertyName;
        var parts = propertyName.Split('.');
        for (int i = 0; i < parts.Length; i++)
        {
            if (parts[i].Length > 0 && char.IsUpper(parts[i][0]))
            {
                parts[i] = char.ToLowerInvariant(parts[i][0]) + parts[i][1..];
            }
        }
        return string.Join('.', parts);
    }
}
