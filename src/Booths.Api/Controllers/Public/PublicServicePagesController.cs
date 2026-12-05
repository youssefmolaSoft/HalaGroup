using Booths.Application.ServicePages.Dtos;
using Booths.Application.ServicePages.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Public;

[ApiController]
[AllowAnonymous]
[Route("api/v1/pages/services")]
public class PublicServicePagesController : ControllerBase
{
    private readonly IServicePagesService _servicePagesService;

    public PublicServicePagesController(IServicePagesService servicePagesService)
    {
        _servicePagesService = servicePagesService;
    }

    [HttpGet]
    [OutputCache(PolicyName = "ServicePagesPolicy")]
    [ProducesResponseType(typeof(IReadOnlyList<PublicServiceListItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<PublicServiceListItemDto>>> GetAll(
        [FromQuery] string? lang,
        CancellationToken cancellationToken = default)
    {
        var locale = ResolveLocale(lang);
        var items = await _servicePagesService.GetPublicListAsync(locale, cancellationToken);
        return Ok(items);
    }

    [HttpGet("{slug}")]
    [OutputCache(PolicyName = "ServicePagesPolicy")]
    [ProducesResponseType(typeof(PublicServiceDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicServiceDetailDto>> GetBySlug(
        string slug,
        [FromQuery] string? lang,
        CancellationToken cancellationToken = default)
    {
        var locale = ResolveLocale(lang);
        var page = await _servicePagesService.GetPublicBySlugAsync(slug, locale, cancellationToken);
        if (page == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Service page not found",
                Detail = "صفحة الخدمة غير موجودة أو غير منشورة.",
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
}
