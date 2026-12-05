using Booths.Application.SiteContent.Dtos;
using Booths.Application.SiteContent.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Public;

[ApiController]
[Route("api/v1/site")]
[AllowAnonymous]
[Produces("application/json")]
public class SiteContentController : ControllerBase
{
    private readonly ISiteContentService _siteContentService;

    public SiteContentController(ISiteContentService siteContentService)
    {
        _siteContentService = siteContentService;
    }

    /// <summary>
    /// Gets the public hero section content in the requested language (ar, en, tr).
    /// </summary>
    [HttpGet("hero")]
    [ProducesResponseType(typeof(PublicHeroDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicHeroDto>> GetHero([FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var hero = await _siteContentService.GetPublicHeroAsync(locale, cancellationToken);
        return Ok(hero);
    }

    private string GetCurrentLocale(string? queryLang)
    {
        if (!string.IsNullOrWhiteSpace(queryLang))
        {
            return queryLang;
        }

        var headerLang = Request.Headers.AcceptLanguage.FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(headerLang))
        {
            return headerLang.Split(',')[0].Split(';')[0].Trim();
        }

        return "ar";
    }
}
