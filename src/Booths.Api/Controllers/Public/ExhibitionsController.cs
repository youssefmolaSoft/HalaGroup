using System.Globalization;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.Exhibitions.Interfaces;
using Microsoft.AspNetCore.Mvc;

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
    /// Gets a paged list of published exhibitions with optional filtering by sector, city, date, and status.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<ExhibitionListDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<ExhibitionListDto>>> GetExhibitions(
        [FromQuery] ExhibitionFilterParams filters, 
        CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetPublicExhibitionsAsync(filters, locale, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Gets all distinct filter options (countries, cities by country, and years) across all published exhibitions.
    /// </summary>
    [HttpGet("filters")]
    [ProducesResponseType(typeof(PublicExhibitionFiltersDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicExhibitionFiltersDto>> GetFilters(CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetPublicFiltersAsync(locale, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Gets the featured exhibition for the hero section.
    /// </summary>
    [HttpGet("featured")]
    [ProducesResponseType(typeof(ExhibitionDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult<ExhibitionDetailDto>> GetFeatured(CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetFeaturedExhibitionAsync(locale, cancellationToken);
        if (result == null)
        {
            return NoContent();
        }

        return Ok(result);
    }

    /// <summary>
    /// Gets upcoming and ongoing exhibitions for the home page section (soonest first).
    /// </summary>
    [HttpGet("upcoming")]
    [ProducesResponseType(typeof(List<ExhibitionListDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<ExhibitionListDto>>> GetUpcoming(
        [FromQuery] int limit = 6, 
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetUpcomingExhibitionsAsync(limit, locale, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Gets an exhibition by slug in the requested locale (with fallback).
    /// </summary>
    [HttpGet("{slug}")]
    [ProducesResponseType(typeof(ExhibitionDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ExhibitionDetailDto>> GetBySlug(
        [FromRoute] string slug, 
        CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale();
        var result = await _exhibitionService.GetPublicExhibitionBySlugAsync(slug, locale, cancellationToken);
        if (result == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Exhibition Not Found",
                Detail = $"No published exhibition found matching slug '{slug}'.",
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
