using System.Globalization;
using Booths.Application.Auth.Constants;
using Booths.Application.Common.Helpers;
using Booths.Application.Statistics.Dtos;
using Booths.Application.Statistics.Interfaces;
using Booths.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/stats")]
[Authorize(Policy = Permissions.Statistics.Read)]
[Produces("application/json")]
public class AdminStatsController : ControllerBase
{
    public const int MinYear = 2000;
    public const int MaxYear = 2100;

    private readonly IAdminStatisticsService _statisticsService;
    private readonly IAuthorizationService _authorizationService;

    public AdminStatsController(
        IAdminStatisticsService statisticsService,
        IAuthorizationService authorizationService)
    {
        _statisticsService = statisticsService;
        _authorizationService = authorizationService;
    }

    /// <summary>
    /// Admin: Get content and operational statistics overview for the dashboard.
    /// </summary>
    [HttpGet("overview")]
    [ProducesResponseType(typeof(AdminStatsOverviewDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AdminStatsOverviewDto>> GetOverview(
        [FromQuery] int? year = null,
        [FromQuery] string? type = null,
        [FromQuery] string? lang = null,
        CancellationToken cancellationToken = default)
    {
        var errors = new Dictionary<string, string[]>();

        if (year.HasValue && (year.Value < MinYear || year.Value > MaxYear))
        {
            errors["year"] = new[]
            {
                $"السنة غير صالحة. يجب أن تكون بين {MinYear} و {MaxYear}."
            };
        }

        if (!TryParseTypeFilter(type, out var parsedType))
        {
            errors["type"] = new[]
            {
                "نوع الفعالية غير صالح. القيم المسموحة: all أو exhibition (1) أو conference (2)."
            };
        }

        if (errors.Count > 0)
        {
            return BadRequest(new ValidationProblemDetails(errors)
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid Query Parameters",
                Detail = "معاملات البحث غير صالحة.",
                Instance = HttpContext.Request.Path
            });
        }

        var locale = ResolveLocale(lang);
        var auditAuth = await _authorizationService.AuthorizeAsync(User, Permissions.Audit.Read);
        var overview = await _statisticsService.GetOverviewAsync(
            year,
            parsedType,
            locale,
            auditAuth.Succeeded,
            cancellationToken);

        return Ok(overview);
    }

    private static bool TryParseTypeFilter(string? raw, out ExhibitionType? parsed)
    {
        parsed = null;
        if (string.IsNullOrWhiteSpace(raw))
        {
            return true;
        }

        var normalized = raw.Trim().ToLowerInvariant();
        switch (normalized)
        {
            case "all":
                parsed = null;
                return true;
            case "exhibition":
            case "exhibitions":
            case "1":
                parsed = ExhibitionType.Exhibition;
                return true;
            case "conference":
            case "conferences":
            case "2":
                parsed = ExhibitionType.Conference;
                return true;
            default:
                return false;
        }
    }

    private string ResolveLocale(string? queryLang)
    {
        if (!string.IsNullOrWhiteSpace(queryLang))
        {
            return LocaleHelper.NormalizeLocale(queryLang);
        }

        var culture = CultureInfo.CurrentCulture.TwoLetterISOLanguageName.ToLowerInvariant();
        return LocaleHelper.NormalizeLocale(culture);
    }
}
