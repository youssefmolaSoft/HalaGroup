using System.Security.Claims;
using Booths.Application.Auth.Constants;
using Booths.Application.ServicePages.Dtos;
using Booths.Application.ServicePages.Interfaces;
using Booths.Application.Statistics.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/pages/services")]
public class AdminServicePagesController : ControllerBase
{
    private readonly IServicePagesService _servicePagesService;
    private readonly IValidator<SaveServicePageRequest> _validator;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;

    public AdminServicePagesController(
        IServicePagesService servicePagesService,
        IValidator<SaveServicePageRequest> validator,
        IOutputCacheStore outputCache,
        IStatsCache statsCache)
    {
        _servicePagesService = servicePagesService;
        _validator = validator;
        _outputCache = outputCache;
        _statsCache = statsCache;
    }

    [HttpGet]
    [Authorize(Policy = Permissions.ServicePages.Read)]
    [ProducesResponseType(typeof(IReadOnlyList<AdminServicePageListItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AdminServicePageListItemDto>>> GetAll(
        CancellationToken cancellationToken)
    {
        var items = await _servicePagesService.GetAdminListAsync(cancellationToken);
        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.ServicePages.Read)]
    [ProducesResponseType(typeof(AdminServicePageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminServicePageDetailDto>> GetById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var detail = await _servicePagesService.GetAdminByIdAsync(id, cancellationToken);
        if (detail == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Service page not found",
                Detail = "صفحة الخدمة غير موجودة.",
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        Response.Headers.ETag = $"\"{detail.RowVersion}\"";
        return Ok(detail);
    }

    [HttpPost]
    [Authorize(Policy = Permissions.ServicePages.Write)]
    [ProducesResponseType(typeof(AdminServicePageDetailDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminServicePageDetailDto>> Create(
        [FromBody] SaveServicePageRequest request,
        CancellationToken cancellationToken)
    {
        var validation = await _validator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid) return ValidationErrorResponse(validation);

        var (userId, email, ip, ua) = GetAuditContext();
        var created = await _servicePagesService.CreateAsync(request, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(cancellationToken);

        Response.Headers.ETag = $"\"{created.RowVersion}\"";
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.ServicePages.Write)]
    [ProducesResponseType(typeof(AdminServicePageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminServicePageDetailDto>> Update(
        Guid id,
        [FromBody] SaveServicePageRequest request,
        CancellationToken cancellationToken)
    {
        var validation = await _validator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid) return ValidationErrorResponse(validation);

        var ifMatch = Request.Headers.IfMatch.FirstOrDefault();
        var (userId, email, ip, ua) = GetAuditContext();
        var updated = await _servicePagesService.UpdateAsync(id, request, ifMatch, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(cancellationToken);

        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.ServicePages.Write)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(
        Guid id,
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        await _servicePagesService.DeleteAsync(id, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPut("reorder")]
    [Authorize(Policy = Permissions.ServicePages.Write)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Reorder(
        [FromBody] ReorderServicePagesRequest request,
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        await _servicePagesService.ReorderAsync(request, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:guid}/cover")]
    [Authorize(Policy = Permissions.ServicePages.Write)]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(UploadServiceCoverResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<UploadServiceCoverResponse>> UploadCover(
        Guid id,
        IFormFile? file,
        CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "No file provided",
                Detail = "يرجى اختيار صورة غلاف لرفعها.",
                Status = StatusCodes.Status400BadRequest,
                Instance = HttpContext.Request.Path
            });
        }

        var (userId, email, ip, ua) = GetAuditContext();
        await using var stream = file.OpenReadStream();
        var result = await _servicePagesService.UploadCoverAsync(
            id, stream, file.FileName, userId, email, ip, ua, cancellationToken);

        await InvalidateCachesAsync(cancellationToken);
        Response.Headers.ETag = $"\"{result.RowVersion}\"";
        return Ok(result);
    }

    [HttpDelete("{id:guid}/cover")]
    [Authorize(Policy = Permissions.ServicePages.Write)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<ActionResult<object>> RemoveCover(
        Guid id,
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetAuditContext();
        var rowVersion = await _servicePagesService.RemoveCoverAsync(id, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(cancellationToken);
        Response.Headers.ETag = $"\"{rowVersion}\"";
        return Ok(new { rowVersion });
    }

    private async Task InvalidateCachesAsync(CancellationToken cancellationToken)
    {
        await _outputCache.EvictByTagAsync("service-pages", cancellationToken);
        await _outputCache.EvictByTagAsync("home-services", cancellationToken);
        await _outputCache.EvictByTagAsync("home-sections", cancellationToken);
        _statsCache.InvalidateTags(StatsCacheTags.ServicePages, StatsCacheTags.HomeSections, StatsCacheTags.Audit);
    }

    private ActionResult ValidationErrorResponse(FluentValidation.Results.ValidationResult validation)
    {
        var errors = validation.Errors
            .GroupBy(e => ToCamelCasePath(e.PropertyName))
            .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());

        return UnprocessableEntity(new ValidationProblemDetails(errors)
        {
            Title = "Validation Failed",
            Detail = "يرجى تصحيح أخطاء التحقق في الحقول التالية.",
            Status = StatusCodes.Status422UnprocessableEntity,
            Instance = HttpContext.Request.Path
        });
    }

    private (Guid? UserId, string? Email, string Ip, string UserAgent) GetAuditContext()
    {
        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        Guid? userId = Guid.TryParse(idStr, out var parsed) ? parsed : null;
        var email = User.FindFirstValue(ClaimTypes.Email) ?? User.Identity?.Name;
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var ua = Request.Headers.UserAgent.ToString();
        if (string.IsNullOrWhiteSpace(ua)) ua = "unknown";
        return (userId, email, ip, ua);
    }

    private static string ToCamelCasePath(string propertyName)
    {
        if (string.IsNullOrWhiteSpace(propertyName)) return string.Empty;
        var segments = propertyName.Split('.');
        return string.Join(".", segments.Select(s =>
            string.IsNullOrEmpty(s) ? s : char.ToLowerInvariant(s[0]) + s[1..]));
    }
}
