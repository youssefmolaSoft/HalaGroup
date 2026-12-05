using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Booths.Application.HomeSections.Dtos;
using Booths.Application.HomeSections.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.Net.Http.Headers;

namespace Booths.Api.Controllers.Public;

[ApiController]
[AllowAnonymous]
[Produces("application/json")]
public class HomeSectionsController : ControllerBase
{
    private readonly IHomeSectionsService _homeSectionsService;

    public HomeSectionsController(IHomeSectionsService homeSectionsService)
    {
        _homeSectionsService = homeSectionsService;
    }

    /// <summary>
    /// Gets all dynamic home sections below the hero (services, testimonials, gallery, contactCta) in one request.
    /// </summary>
    [HttpGet("api/v1/home/sections")]
    [OutputCache(PolicyName = "HomeSectionsPolicy")]
    [ProducesResponseType(typeof(PublicHomeSectionsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicHomeSectionsDto>> GetHomeSections(
        [FromQuery] string? lang,
        CancellationToken cancellationToken)
    {
        var locale = ResolveLocale(lang);
        var result = await _homeSectionsService.GetPublicSectionsAsync(locale, cancellationToken);

        var serialized = JsonSerializer.Serialize(result);
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(serialized)))[..16];
        var etag = $"\"hs-{locale}-{hash}\"";

        Response.Headers.ETag = etag;
        Response.GetTypedHeaders().CacheControl = new CacheControlHeaderValue
        {
            Public = true,
            MaxAge = TimeSpan.FromSeconds(60)
        };

        return Ok(result);
    }

    /// <summary>
    /// Gets a published service page detail by slug.
    /// </summary>
    [HttpGet("api/v1/services/{slug}")]
    [ProducesResponseType(typeof(PublicServicePageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicServicePageDetailDto>> GetServiceBySlug(
        [FromRoute] string slug,
        [FromQuery] string? lang,
        CancellationToken cancellationToken)
    {
        var locale = ResolveLocale(lang);
        var result = await _homeSectionsService.GetPublicServiceBySlugAsync(slug, locale, cancellationToken);
        if (result == null) return NotFound();
        return Ok(result);
    }

    private string ResolveLocale(string? queryLang)
    {
        if (!string.IsNullOrWhiteSpace(queryLang))
        {
            var n = queryLang.Trim().ToLowerInvariant();
            if (n is "ar" or "en" or "tr") return n;
        }

        var culture = CultureInfo.CurrentCulture.TwoLetterISOLanguageName.ToLowerInvariant();
        if (culture is "ar" or "en" or "tr") return culture;

        var headerLang = Request.Headers.AcceptLanguage.FirstOrDefault()?.Split(',')[0].Split(';')[0].Trim().ToLowerInvariant();
        return headerLang is "ar" or "en" or "tr" ? headerLang : "ar";
    }
}
