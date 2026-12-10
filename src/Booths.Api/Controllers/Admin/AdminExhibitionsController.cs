using System.Security.Claims;
using Booths.Api.Extensions;
using Booths.Application.Auth.Constants;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Interfaces;
using Booths.Application.Statistics.Interfaces;
using Booths.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/exhibitions")]
[Produces("application/json")]
public class AdminExhibitionsController : ControllerBase
{
    private readonly IExhibitionService _exhibitionService;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;

    public AdminExhibitionsController(
        IExhibitionService exhibitionService,
        IOutputCacheStore outputCache,
        IStatsCache statsCache)
    {
        _exhibitionService = exhibitionService;
        _outputCache = outputCache;
        _statsCache = statsCache;
    }

    /// <summary>
    /// Admin: List exhibitions with pagination, status, and search filters.
    /// </summary>
    [HttpGet]
    [Authorize(Policy = Permissions.Exhibitions.Read)]
    [ProducesResponseType(typeof(PagedResult<AdminExhibitionListDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResult<AdminExhibitionListDto>>> GetExhibitions(
        [FromQuery] AdminExhibitionFilterParams filters, 
        CancellationToken cancellationToken)
    {
        if (filters.Status.HasValue && !Enum.IsDefined(filters.Status.Value))
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid Status",
                Detail = "حالة المعرض غير صالحة. يجب أن تكون إحدى القيم الثلاث: Draft (0)، أو Published (1)، أو Archived (2)."
            });
        }

        if (filters.Type.HasValue && !Enum.IsDefined(filters.Type.Value))
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid Type",
                Detail = "نوع الفعالية غير صالح. يجب أن يكون Exhibition (0) أو Conference (1)."
            });
        }

        var locale = GetCurrentLocale();
        filters.Search = Request.Query.ReadSearch();
        var result = await _exhibitionService.GetAdminExhibitionsAsync(filters, locale, cancellationToken);
        return Ok(result);
    }

    private string GetCurrentLocale()
    {
        var culture = System.Globalization.CultureInfo.CurrentCulture.TwoLetterISOLanguageName.ToLowerInvariant();
        return culture switch
        {
            "ar" => "ar",
            "en" => "en",
            "tr" => "tr",
            _ => "ar"
        };
    }

    /// <summary>
    /// Admin: Get full exhibition details with all translations.
    /// </summary>
    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.Exhibitions.Read)]
    [ProducesResponseType(typeof(AdminExhibitionDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminExhibitionDetailDto>> GetById(
        [FromRoute] Guid id, 
        CancellationToken cancellationToken)
    {
        var result = await _exhibitionService.GetAdminExhibitionByIdAsync(id, cancellationToken);
        if (result == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Exhibition Not Found",
                Detail = $"Exhibition with id '{id}' was not found.",
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(result);
    }

    /// <summary>
    /// Admin: Create an exhibition with all translations at once (created as Draft).
    /// </summary>
    [HttpPost]
    [Authorize(Policy = Permissions.Exhibitions.Write)]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        [FromBody] CreateExhibitionRequest request, 
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        var id = await _exhibitionService.CreateExhibitionAsync(
            request, userId, email, ip, ua, cancellationToken);
        var createdType = Enum.IsDefined(request.Type) ? request.Type : ExhibitionType.Exhibition;
        await EvictTypeCacheAsync(createdType, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, new { id });
    }

    /// <summary>
    /// Admin: Update an exhibition and upsert all translations at once.
    /// </summary>
    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.Exhibitions.Write)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        [FromRoute] Guid id, 
        [FromBody] UpdateExhibitionRequest request, 
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        var updatedType = await _exhibitionService.UpdateExhibitionAsync(
            id, request, userId, email, ip, ua, cancellationToken);
        await EvictTypeCacheAsync(updatedType, cancellationToken);
        return NoContent();
    }

    private (Guid? userId, string? email, string ip, string ua) GetAuditContext()
    {
        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        Guid? userId = Guid.TryParse(idStr, out var parsed) ? parsed : null;
        var email = User.FindFirstValue(ClaimTypes.Email) ?? User.Identity?.Name;
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var ua = Request.Headers.UserAgent.ToString();
        if (string.IsNullOrWhiteSpace(ua)) ua = "unknown";
        return (userId, email, ip, ua);
    }

    /// <summary>
    /// Admin: Delete an exhibition.
    /// </summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.Exhibitions.Delete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid id, 
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        var deletedType = await _exhibitionService.DeleteExhibitionAsync(id, userId, email, ip, ua, cancellationToken);
        await EvictTypeCacheAsync(deletedType, cancellationToken);
        return NoContent();
    }

    /// <summary>
    /// Admin: Publish an exhibition. Requires Arabic ('ar') and English ('en') Name and ShortDescription.
    /// </summary>
    [HttpPost("{id:guid}/publish")]
    [Authorize(Policy = Permissions.Exhibitions.Publish)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Publish(
        [FromRoute] Guid id, 
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        var publishedType = await _exhibitionService.PublishExhibitionAsync(id, userId, email, ip, ua, cancellationToken);
        await EvictTypeCacheAsync(publishedType, cancellationToken);
        return Ok(new { message = "Exhibition published successfully." });
    }

    /// <summary>
    /// Admin: Archive an exhibition.
    /// </summary>
    [HttpPost("{id:guid}/archive")]
    [Authorize(Policy = Permissions.Exhibitions.Write)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Archive(
        [FromRoute] Guid id, 
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        var archivedType = await _exhibitionService.ArchiveExhibitionAsync(id, userId, email, ip, ua, cancellationToken);
        await EvictTypeCacheAsync(archivedType, cancellationToken);
        return Ok(new { message = "Exhibition archived successfully." });
    }

    private async Task EvictTypeCacheAsync(ExhibitionType type, CancellationToken cancellationToken)
    {
        var tag = type == ExhibitionType.Conference ? "conferences" : "exhibitions";
        await _outputCache.EvictByTagAsync(tag, cancellationToken);
        await _outputCache.EvictByTagAsync("service-pages", cancellationToken);
        _statsCache.InvalidateTags(StatsCacheTags.Events, StatsCacheTags.Audit);
    }

    /// <summary>
    /// Admin: Seed database with rich sample data (Venues, Sectors, Exhibitions) for development/testing.
    /// </summary>
    [HttpPost("seed")]
    [Authorize(Policy = Permissions.Exhibitions.Write)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> SeedDatabase([FromServices] Booths.Infrastructure.Data.BoothsDbContext context)
    {
        await Booths.Infrastructure.Data.Seed.DbInitializer.SeedAsync(context);
        _statsCache.InvalidateTags(StatsCacheTags.Events, StatsCacheTags.Sectors, StatsCacheTags.Venues);
        return Ok(new { message = "Database seeded successfully with rich sample exhibitions, venues, and sectors." });
    }
}
