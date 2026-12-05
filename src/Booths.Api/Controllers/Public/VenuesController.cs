using Booths.Application.Venues.Dtos;
using Booths.Application.Venues.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Public;

[ApiController]
[Route("api/v1/venues")]
[Produces("application/json")]
public class VenuesController : ControllerBase
{
    private readonly IVenueService _venueService;

    public VenuesController(IVenueService venueService)
    {
        _venueService = venueService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<VenueDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetVenues([FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var venues = await _venueService.GetVenuesAsync(locale, cancellationToken);
        return Ok(venues);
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
