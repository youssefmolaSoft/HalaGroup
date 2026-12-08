using Booths.Application.Auth.Constants;
using Booths.Application.Statistics.Interfaces;
using Booths.Application.VisitorServices.Dtos;
using Booths.Application.VisitorServices.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/visitor-services")]
[Authorize(Policy = Permissions.VisitorServices.Manage)]
[Produces("application/json")]
public class AdminVisitorServicesController : ControllerBase
{
    private readonly IVisitorServiceService _visitorServiceService;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;

    public AdminVisitorServicesController(IVisitorServiceService visitorServiceService, IOutputCacheStore outputCache, IStatsCache statsCache)
    {
        _visitorServiceService = visitorServiceService;
        _outputCache = outputCache;
        _statsCache = statsCache;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AdminVisitorServiceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var services = await _visitorServiceService.GetAdminVisitorServicesAsync(locale, cancellationToken);
        return Ok(services);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(AdminVisitorServiceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(Guid id, [FromQuery] string? lang, CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var service = await _visitorServiceService.GetAdminVisitorServiceByIdAsync(id, locale, cancellationToken);
        if (service == null)
        {
            return NotFound();
        }
        return Ok(service);
    }

    [HttpPost]
    [ProducesResponseType(typeof(AdminVisitorServiceDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create([FromBody] CreateVisitorServiceRequest request, CancellationToken cancellationToken)
    {
        var created = await _visitorServiceService.CreateAsync(request, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(AdminVisitorServiceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateVisitorServiceRequest request, CancellationToken cancellationToken)
    {
        var updated = await _visitorServiceService.UpdateAsync(id, request, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return Ok(updated);
    }

    [HttpPost("{id:guid}/activate")]
    [ProducesResponseType(typeof(AdminVisitorServiceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Activate(Guid id, CancellationToken cancellationToken)
    {
        var activated = await _visitorServiceService.ActivateAsync(id, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return Ok(activated);
    }

    [HttpPost("{id:guid}/deactivate")]
    [ProducesResponseType(typeof(AdminVisitorServiceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Deactivate(Guid id, CancellationToken cancellationToken)
    {
        var deactivated = await _visitorServiceService.DeactivateAsync(id, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return Ok(deactivated);
    }

    [HttpPut("reorder")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Reorder([FromBody] ReorderVisitorServicesRequest request, CancellationToken cancellationToken)
    {
        await _visitorServiceService.ReorderAsync(request, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await _visitorServiceService.DeleteAsync(id, cancellationToken);
        await EvictSharedCachesAsync(cancellationToken);
        return NoContent();
    }

    private async Task EvictSharedCachesAsync(CancellationToken cancellationToken)
    {
        await _outputCache.EvictByTagAsync("exhibitions", cancellationToken);
        await _outputCache.EvictByTagAsync("conferences", cancellationToken);
        _statsCache.InvalidateTags(StatsCacheTags.VisitorServices);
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
