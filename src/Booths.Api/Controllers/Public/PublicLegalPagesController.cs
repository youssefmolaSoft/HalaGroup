using Booths.Application.LegalPages;
using Booths.Application.LegalPages.Dtos;
using Booths.Application.LegalPages.Interfaces;
using Booths.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace Booths.Api.Controllers.Public;

[ApiController]
[AllowAnonymous]
[Route("api/v1/legal-pages")]
[EnableRateLimiting("legal-pages-public")]
[Produces("application/json")]
public class PublicLegalPagesController : ControllerBase
{
    private readonly ILegalPagesService _legalPagesService;

    public PublicLegalPagesController(ILegalPagesService legalPagesService)
    {
        _legalPagesService = legalPagesService;
    }

    [HttpGet]
    [OutputCache(PolicyName = "LegalPagesPolicy")]
    [ProducesResponseType(typeof(IReadOnlyList<PublicLegalNavItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<PublicLegalNavItemDto>>> GetAll(
        [FromQuery] string? lang,
        CancellationToken cancellationToken = default)
    {
        var locale = ResolveLocale(lang);
        var items = await _legalPagesService.GetPublicListAsync(locale, cancellationToken);
        return Ok(items);
    }

    [HttpGet("by-kind/{kind}")]
    [OutputCache(PolicyName = "LegalPagesPolicy")]
    [ProducesResponseType(typeof(PublicLegalPageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicLegalPageDetailDto>> GetByKind(
        string kind,
        [FromQuery] string? lang,
        CancellationToken cancellationToken = default)
    {
        if (!TryParseKind(kind, out var parsedKind))
        {
            return NotFound(new ProblemDetails
            {
                Title = "Legal page not found",
                Detail = LegalValidationMessages.NotFound(),
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        var locale = ResolveLocale(lang);
        var page = await _legalPagesService.GetPublicByKindAsync(parsedKind, locale, cancellationToken);
        if (page == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Legal page not found",
                Detail = LegalValidationMessages.NotFound(),
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(page);
    }

    [HttpGet("{slug}")]
    [OutputCache(PolicyName = "LegalPagesPolicy")]
    [ProducesResponseType(typeof(PublicLegalPageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicLegalPageDetailDto>> GetBySlug(
        string slug,
        [FromQuery] string? lang,
        CancellationToken cancellationToken = default)
    {
        var locale = ResolveLocale(lang);
        var page = await _legalPagesService.GetPublicBySlugAsync(slug, locale, cancellationToken);
        if (page == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Legal page not found",
                Detail = LegalValidationMessages.NotFound(),
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(page);
    }

    private string ResolveLocale(string? lang)
    {
        if (!string.IsNullOrWhiteSpace(lang)) return lang.Trim();
        var acceptLang = Request.Headers.AcceptLanguage.FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(acceptLang))
        {
            return acceptLang.Split(',').First().Split('-').First().Trim();
        }
        return "ar";
    }

    private static bool TryParseKind(string? raw, out LegalPageKind kind)
    {
        kind = default;
        if (string.IsNullOrWhiteSpace(raw)) return false;

        var cleaned = raw.Trim();
        if (cleaned.Equals("privacy", StringComparison.OrdinalIgnoreCase) ||
            cleaned.Equals("privacy-policy", StringComparison.OrdinalIgnoreCase))
        {
            kind = LegalPageKind.PrivacyPolicy;
            return true;
        }

        if (Enum.TryParse<LegalPageKind>(cleaned, ignoreCase: true, out var parsed) &&
            Enum.IsDefined(typeof(LegalPageKind), parsed))
        {
            kind = parsed;
            return true;
        }

        return false;
    }
}
