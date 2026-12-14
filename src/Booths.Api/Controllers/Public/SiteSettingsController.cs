using System.Globalization;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.Net.Http.Headers;

namespace Booths.Api.Controllers.Public;

[ApiController]
[Route("api/v1/site-settings")]
[Produces("application/json")]
public class SiteSettingsController : ControllerBase
{
    private readonly ISiteSettingsService _siteSettingsService;

    public SiteSettingsController(ISiteSettingsService siteSettingsService)
    {
        _siteSettingsService = siteSettingsService;
    }

    /// <summary>
    /// Gets public contact details and active ordered social links in the requested locale (English fallback).
    /// </summary>
    [HttpGet]
    [OutputCache(PolicyName = "SiteSettingsPolicy")]
    [ProducesResponseType(typeof(PublicSiteSettingsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicSiteSettingsDto>> Get(
        [FromQuery] string? lang,
        CancellationToken cancellationToken)
    {
        var locale = ResolveLocale(lang);
        var dto = await _siteSettingsService.GetPublicAsync(locale, cancellationToken);

        Response.GetTypedHeaders().CacheControl = new CacheControlHeaderValue
        {
            Public = true,
            MaxAge = TimeSpan.FromSeconds(60)
        };

        return Ok(dto);
    }

    private static string ResolveLocale(string? lang)
    {
        if (!string.IsNullOrWhiteSpace(lang))
        {
            var normalized = lang.Trim().ToLowerInvariant();
            if (normalized is "ar" or "en" or "tr") return normalized;
        }

        var culture = CultureInfo.CurrentCulture.TwoLetterISOLanguageName.ToLowerInvariant();
        return culture is "ar" or "en" or "tr" ? culture : "ar";
    }
}
