using System.Globalization;
using Booths.Api.Caching;
using Booths.Api.Extensions;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.Exhibitions.Interfaces;
using Booths.Domain.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Public;

[ApiController]
[Route("api/v1/exhibitions")]
[Produces("application/json")]
public class ExhibitionsController : ControllerBase
{
    private readonly IExhibitionService _exhibitionService;

    public ExhibitionsController(IExhibitionService exhibitionService)
    {
        _exhibitionService = exhibitionService;
    }

    /// <summary>
    /// Gets a paged list of published events (exhibitions or conferences) with filtering and sorting.
    /// </summary>
    /// <remarks>Use search for text queries. q is an alias when search is omitted.</remarks>
    [HttpGet]
    [OutputCache(PolicyName = "TypeScopedEventsPolicy")]
    [ProducesResponseType(typeof(PagedResult<ExhibitionListDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<ExhibitionListDto>>> GetExhibitions(
        [FromQuery] ExhibitionFilterParams filters, 
        CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale();
        filters.Search = Request.Query.ReadSearch(publicAlias: true);
        var result = await _exhibitionService.GetPublicExhibitionsAsync(filters, locale, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Gets all distinct non-zero filter options (sectors, countries, cities, and years) for published items of the given type.
    /// </summary>
    [HttpGet("filters")]
    [OutputCache(PolicyName = "TypeScopedEventsPolicy")]
    [ProducesResponseType(typeof(PublicExhibitionFiltersDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicExhibitionFiltersDto>> GetFilters(
        [FromQuery] ExhibitionType? type = null,
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetPublicFiltersAsync(
            locale,
            type ?? ExhibitionType.Exhibition,
            cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Gets the featured event for the given type (default Exhibition).
    /// </summary>
    [HttpGet("featured")]
    [OutputCache(PolicyName = "TypeScopedEventsPolicy")]
    [ProducesResponseType(typeof(ExhibitionDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult<ExhibitionDetailDto>> GetFeatured(
        [FromQuery] ExhibitionType? type = null,
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetFeaturedExhibitionAsync(
            locale,
            type ?? ExhibitionType.Exhibition,
            cancellationToken);
        if (result == null)
        {
            return NoContent();
        }

        return Ok(result);
    }

    /// <summary>
    /// Gets the Hero exhibition configured in Site Content -> Hero (falling back to the nearest ongoing/upcoming exhibition, independent of IsFeatured).
    /// </summary>
    [HttpGet("hero")]
    [OutputCache(PolicyName = "TypeScopedEventsPolicy")]
    [ProducesResponseType(typeof(ExhibitionDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult<ExhibitionDetailDto>> GetHero(CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetHeroExhibitionAsync(locale, cancellationToken);
        if (result == null)
        {
            return NoContent();
        }

        return Ok(result);
    }

    /// <summary>
    /// Gets upcoming and ongoing events for the given type, featured first and then by date.
    /// </summary>
    [HttpGet("upcoming")]
    [OutputCache(PolicyName = "TypeScopedEventsPolicy")]
    [ProducesResponseType(typeof(List<ExhibitionListDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<ExhibitionListDto>>> GetUpcoming(
        [FromQuery] int limit = 6,
        [FromQuery] ExhibitionType? type = null,
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetUpcomingExhibitionsAsync(
            limit,
            locale,
            type ?? ExhibitionType.Exhibition,
            cancellationToken);
        HttpContext.Items[TypeScopedEventsOutputCachePolicy.UpcomingEventsKey] = result;
        return Ok(result);
    }

    /// <summary>
    /// Lightweight sitemap endpoint returning published exhibitions and conferences with alternates and updatedAt.
    /// </summary>
    [HttpGet("sitemap")]
    [OutputCache(PolicyName = "TypeScopedEventsPolicy")]
    [ProducesResponseType(typeof(List<ExhibitionSitemapItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<ExhibitionSitemapItemDto>>> GetSitemap(CancellationToken cancellationToken = default)
    {
        var items = await _exhibitionService.GetPublishedSitemapItemsAsync(cancellationToken);
        return Ok(items);
    }

    /// <summary>
    /// Gets an exhibition or conference by slug in the requested locale and type (default Exhibition).
    /// </summary>
    [HttpGet("{slug}")]
    [OutputCache(PolicyName = "TypeScopedEventsPolicy")]
    [ProducesResponseType(typeof(ExhibitionDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ExhibitionDetailDto>> GetBySlug(
        [FromRoute] string slug,
        [FromQuery] ExhibitionType? type = null,
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale();
        var resolvedType = type ?? ExhibitionType.Exhibition;
        var result = await _exhibitionService.GetPublicExhibitionBySlugAsync(
            slug,
            locale,
            resolvedType,
            cancellationToken);
        if (result == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Not Found",
                Detail = $"No published {resolvedType} found matching slug '{slug}'.",
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(result);
    }

    private string GetCurrentLocale()
    {
        var culture = CultureInfo.CurrentCulture.TwoLetterISOLanguageName.ToLowerInvariant();
        return culture switch
        {
            "ar" => "ar",
            "en" => "en",
            "tr" => "tr",
            _ => "ar"
        };
    }
}
