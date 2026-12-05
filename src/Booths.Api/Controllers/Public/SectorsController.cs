using Booths.Application.Sectors.Dtos;
using Booths.Application.Sectors.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Public;

[ApiController]
[Route("api/v1/sectors")]
[Produces("application/json")]
public class SectorsController : ControllerBase
{
    private readonly ISectorService _sectorService;

    public SectorsController(ISectorService sectorService)
    {
        _sectorService = sectorService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<SectorDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSectors([FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var sectors = await _sectorService.GetSectorsAsync(locale, cancellationToken);
        return Ok(sectors);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(SectorDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetSectorById(Guid id, [FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var sector = await _sectorService.GetSectorByIdAsync(id, locale, cancellationToken);
        if (sector == null)
        {
            return NotFound();
        }
        return Ok(sector);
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
