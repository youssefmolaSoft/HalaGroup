using Booths.Api.Extensions;
using Booths.Application.Auth.Constants;
using Booths.Application.Common.Models;
using Booths.Application.Statistics.Interfaces;
using Booths.Application.Venues.Dtos;
using Booths.Application.Venues.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/venues")]
[Authorize(Policy = Permissions.Venues.Manage)]
[Produces("application/json")]
public class AdminVenuesController : ControllerBase
{
    private readonly IVenueService _venueService;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;

    public AdminVenuesController(IVenueService venueService, IOutputCacheStore outputCache, IStatsCache statsCache)
    {
        _venueService = venueService;
        _outputCache = outputCache;
        _statsCache = statsCache;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<VenueDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetVenues([FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var venues = await _venueService.GetVenuesAsync(locale, cancellationToken);
        return Ok(venues);
    }

    [HttpGet("paged")]
    [ProducesResponseType(typeof(PagedResult<VenueDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPagedVenues(
        [FromQuery] string? search,
        [FromQuery] string? country,
        [FromQuery] string? city,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? lang = null,
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale(lang);
        var result = await _venueService.GetPagedVenuesAsync(
            Request.Query.ReadSearch() ?? search,
            country,
            city,
            locale,
            pageNumber,
            pageSize,
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("filters")]
    [ProducesResponseType(typeof(VenueFilterOptionsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFilterOptions(
        [FromQuery] string? country = null,
        [FromQuery] string? lang = null,
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale(lang);
        var options = await _venueService.GetFilterOptionsAsync(locale, country, cancellationToken);
        return Ok(options);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(VenueDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetVenueById(Guid id, [FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var venue = await _venueService.GetVenueByIdAsync(id, locale, cancellationToken);
        if (venue == null)
        {
            return NotFound();
        }
        return Ok(venue);
    }

    [HttpPost]
    [ProducesResponseType(typeof(VenueDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateVenue([FromBody] CreateVenueRequest request, CancellationToken cancellationToken)
    {
        var venue = await _venueService.CreateVenueAsync(request, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetVenueById), new { id = venue.Id }, venue);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(VenueDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateVenue(Guid id, [FromBody] UpdateVenueRequest request, CancellationToken cancellationToken)
    {
        var venue = await _venueService.UpdateVenueAsync(id, request, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return Ok(venue);
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteVenue(Guid id, CancellationToken cancellationToken)
    {
        await _venueService.DeleteVenueAsync(id, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return NoContent();
    }

    private async Task EvictSharedCachesAsync(CancellationToken cancellationToken)
    {
        await _outputCache.EvictByTagAsync("exhibitions", cancellationToken);
        await _outputCache.EvictByTagAsync("conferences", cancellationToken);
        await _outputCache.EvictByTagAsync("service-pages", cancellationToken);
        _statsCache.InvalidateTags(StatsCacheTags.Venues);
    }

    private string? GetCurrentLocale(string? queryLang)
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
