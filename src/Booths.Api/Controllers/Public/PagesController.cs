using System.Globalization;
using Booths.Application.AboutPage.Dtos;
using Booths.Application.AboutPage.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Public;

[ApiController]
[Route("api/v1/pages")]
[Produces("application/json")]
public class PagesController : ControllerBase
{
    private readonly IAboutPageService _aboutPageService;

    public PagesController(IAboutPageService aboutPageService)
    {
        _aboutPageService = aboutPageService;
    }

    /// <summary>
    /// Gets the published About Us page in the requested locale (with fallback to English).
    /// Returns 404 when unpublished.
    /// </summary>
    [HttpGet("about")]
    [ProducesResponseType(typeof(PublicAboutPageDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicAboutPageDto>> GetAbout(
        [FromQuery] string? lang,
        CancellationToken cancellationToken)
    {
        var locale = ResolveLocale(lang);
        var result = await _aboutPageService.GetPublicAsync(locale, cancellationToken);
        if (result == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "About Page Not Found",
                Detail = "The About page is not published yet.",
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(result);
    }

    private string ResolveLocale(string? lang)
    {
        if (!string.IsNullOrWhiteSpace(lang))
        {
            var normalized = lang.Trim().ToLowerInvariant();
            if (normalized is "ar" or "en" or "tr")
            {
                return normalized;
            }
        }

        var culture = CultureInfo.CurrentCulture.TwoLetterISOLanguageName.ToLowerInvariant();
        return culture is "ar" or "en" or "tr" ? culture : "ar";
    }
}
