using Booths.Api.Extensions;
using Booths.Application.Auth.Constants;
using Booths.Application.Common.Models;
using Booths.Application.Sectors.Dtos;
using Booths.Application.Sectors.Interfaces;
using Booths.Application.Statistics.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/sectors")]
[Authorize(Policy = Permissions.Sectors.Manage)]
[Produces("application/json")]
public class AdminSectorsController : ControllerBase
{
    private readonly ISectorService _sectorService;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;

    public AdminSectorsController(ISectorService sectorService, IOutputCacheStore outputCache, IStatsCache statsCache)
    {
        _sectorService = sectorService;
        _outputCache = outputCache;
        _statsCache = statsCache;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<SectorDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSectors([FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var sectors = await _sectorService.GetSectorsAsync(locale, cancellationToken: cancellationToken);
        return Ok(sectors);
    }

    [HttpGet("paged")]
    [ProducesResponseType(typeof(PagedResult<SectorDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPagedSectors(
        [FromQuery] string? search,
        [FromQuery] string? localeFilter,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? lang = null,
        CancellationToken cancellationToken = default)
    {
        var locale = GetCurrentLocale(lang);
        var result = await _sectorService.GetPagedSectorsAsync(
            Request.Query.ReadSearch() ?? search,
            localeFilter,
            locale,
            pageNumber,
            pageSize,
            cancellationToken);
        return Ok(result);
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

    [HttpPost]
    [ProducesResponseType(typeof(SectorDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateSector([FromBody] CreateSectorRequest request, CancellationToken cancellationToken)
    {
        var sector = await _sectorService.CreateSectorAsync(request, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetSectorById), new { id = sector.Id }, sector);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(SectorDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateSector(Guid id, [FromBody] UpdateSectorRequest request, CancellationToken cancellationToken)
    {
        var sector = await _sectorService.UpdateSectorAsync(id, request, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return Ok(sector);
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteSector(Guid id, CancellationToken cancellationToken)
    {
        await _sectorService.DeleteSectorAsync(id, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return NoContent();
    }

    private async Task EvictSharedCachesAsync(CancellationToken cancellationToken)
    {
        await _outputCache.EvictByTagAsync("exhibitions", cancellationToken);
        await _outputCache.EvictByTagAsync("conferences", cancellationToken);
        await _outputCache.EvictByTagAsync("sectors", cancellationToken);
        await _outputCache.EvictByTagAsync("service-pages", cancellationToken);
        _statsCache.InvalidateTags(StatsCacheTags.Sectors);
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
