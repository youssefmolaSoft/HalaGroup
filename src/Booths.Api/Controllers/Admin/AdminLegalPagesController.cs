using System.Security.Claims;
using Booths.Application.Auth.Constants;
using Booths.Application.LegalPages;
using Booths.Application.LegalPages.Dtos;
using Booths.Application.LegalPages.Interfaces;
using Booths.Application.Statistics.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/legal-pages")]
[EnableRateLimiting("legal-pages-admin")]
[Produces("application/json")]
public class AdminLegalPagesController : ControllerBase
{
    private readonly ILegalPagesService _legalPagesService;
    private readonly IValidator<SaveLegalPageRequest> _saveValidator;
    private readonly IValidator<PublishLegalPageRequest> _publishValidator;
    private readonly IAuthorizationService _authorizationService;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;

    public AdminLegalPagesController(
        ILegalPagesService legalPagesService,
        IValidator<SaveLegalPageRequest> saveValidator,
        IValidator<PublishLegalPageRequest> publishValidator,
        IAuthorizationService authorizationService,
        IOutputCacheStore outputCache,
        IStatsCache statsCache)
    {
        _legalPagesService = legalPagesService;
        _saveValidator = saveValidator;
        _publishValidator = publishValidator;
        _authorizationService = authorizationService;
        _outputCache = outputCache;
        _statsCache = statsCache;
    }

    [HttpGet]
    [Authorize(Policy = Permissions.LegalPages.Read)]
    [ProducesResponseType(typeof(AdminLegalPageListResponseDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminLegalPageListResponseDto>> GetAll(
        CancellationToken cancellationToken)
    {
        var list = await _legalPagesService.GetAdminListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.LegalPages.Read)]
    [ProducesResponseType(typeof(AdminLegalPageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminLegalPageDetailDto>> GetById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var detail = await _legalPagesService.GetAdminByIdAsync(id, cancellationToken);
        if (detail == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Legal page not found",
                Detail = LegalValidationMessages.NotFound(),
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        Response.Headers.ETag = $"\"{detail.RowVersion}\"";
        return Ok(detail);
    }

    [HttpGet("{id:guid}/preview")]
    [Authorize(Policy = Permissions.LegalPages.Read)]
    [ProducesResponseType(typeof(PublicLegalPageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PublicLegalPageDetailDto>> GetPreview(
        Guid id,
        [FromQuery] string? lang = null,
        CancellationToken cancellationToken = default)
    {
        var preview = await _legalPagesService.GetAdminPreviewAsync(id, lang ?? "ar", cancellationToken);
        if (preview == null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Legal page not found",
                Detail = LegalValidationMessages.NotFound(),
                Status = StatusCodes.Status404NotFound,
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(preview);
    }

    [HttpGet("{id:guid}/revisions")]
    [Authorize(Policy = Permissions.LegalPages.Read)]
    [ProducesResponseType(typeof(IReadOnlyList<AdminLegalPageRevisionDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AdminLegalPageRevisionDto>>> GetRevisions(
        Guid id,
        [FromQuery] string? locale = null,
        CancellationToken cancellationToken = default)
    {
        var revisions = await _legalPagesService.GetRevisionsAsync(id, locale, cancellationToken);
        return Ok(revisions);
    }

    [HttpPost]
    [Authorize(Policy = Permissions.LegalPages.Write)]
    [RequestSizeLimit(LegalPagesConstants.MaxRequestBodyBytes)]
    [ProducesResponseType(typeof(AdminLegalPageDetailDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminLegalPageDetailDto>> Create(
        [FromBody] SaveLegalPageRequest request,
        CancellationToken cancellationToken)
    {
        var canPublish = await CanPublishAsync();
        if (request.IsPublished && !canPublish)
        {
            return ForbiddenResult(LegalValidationMessages.CannotPublishUnpublishedForbidden());
        }

        var validation = await _saveValidator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid) return ValidationErrorResponse(validation);

        var (userId, email, ip, ua) = GetAuditContext();
        var created = await _legalPagesService.CreateAsync(request, canPublish, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(created.Slug, cancellationToken);

        Response.Headers.ETag = $"\"{created.RowVersion}\"";
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.LegalPages.Write)]
    [RequestSizeLimit(LegalPagesConstants.MaxRequestBodyBytes)]
    [ProducesResponseType(typeof(AdminLegalPageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminLegalPageDetailDto>> Update(
        Guid id,
        [FromBody] SaveLegalPageRequest request,
        CancellationToken cancellationToken)
    {
        var canPublish = await CanPublishAsync();
        var validation = await _saveValidator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid) return ValidationErrorResponse(validation);

        var ifMatch = Request.Headers.IfMatch.FirstOrDefault();
        var (userId, email, ip, ua) = GetAuditContext();

        try
        {
            var updated = await _legalPagesService.UpdateAsync(
                id, request, ifMatch, canPublish, userId, email, ip, ua, cancellationToken);
            await InvalidateCachesAsync(updated.Slug, cancellationToken);

            Response.Headers.ETag = $"\"{updated.RowVersion}\"";
            return Ok(updated);
        }
        catch (UnpublishConfirmationRequiredException ex)
        {
            return UnpublishWarningConflict(ex);
        }
    }

    [HttpPost("{id:guid}/publish")]
    [Authorize(Policy = Permissions.LegalPages.Publish)]
    [ProducesResponseType(typeof(AdminLegalPageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminLegalPageDetailDto>> Publish(
        Guid id,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] PublishLegalPageRequest? request = null,
        CancellationToken cancellationToken = default)
    {
        if (request != null)
        {
            var validation = await _publishValidator.ValidateAsync(request, cancellationToken);
            if (!validation.IsValid) return ValidationErrorResponse(validation);
        }

        var ifMatch = Request.Headers.IfMatch.FirstOrDefault();
        var (userId, email, ip, ua) = GetAuditContext();
        var updated = await _legalPagesService.PublishAsync(id, request, ifMatch, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(updated.Slug, cancellationToken);

        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    [HttpPost("{id:guid}/unpublish")]
    [Authorize(Policy = Permissions.LegalPages.Publish)]
    [ProducesResponseType(typeof(AdminLegalPageDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminLegalPageDetailDto>> Unpublish(
        Guid id,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] UnpublishLegalPageRequest? request = null,
        CancellationToken cancellationToken = default)
    {
        var ifMatch = Request.Headers.IfMatch.FirstOrDefault();
        var (userId, email, ip, ua) = GetAuditContext();

        try
        {
            var updated = await _legalPagesService.UnpublishAsync(
                id, request, ifMatch, userId, email, ip, ua, cancellationToken);
            await InvalidateCachesAsync(updated.Slug, cancellationToken);

            Response.Headers.ETag = $"\"{updated.RowVersion}\"";
            return Ok(updated);
        }
        catch (UnpublishConfirmationRequiredException ex)
        {
            return UnpublishWarningConflict(ex);
        }
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.LegalPages.Write)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Delete(
        Guid id,
        CancellationToken cancellationToken)
    {
        var existing = await _legalPagesService.GetAdminByIdAsync(id, cancellationToken);
        var canPublish = await CanPublishAsync();
        var (userId, email, ip, ua) = GetAuditContext();
        await _legalPagesService.DeleteAsync(id, canPublish, userId, email, ip, ua, cancellationToken);
        await InvalidateCachesAsync(existing?.Slug, cancellationToken);
        return NoContent();
    }

    private async Task<bool> CanPublishAsync()
    {
        var result = await _authorizationService.AuthorizeAsync(User, Permissions.LegalPages.Publish);
        return result.Succeeded;
    }

    private async Task InvalidateCachesAsync(string? slug, CancellationToken cancellationToken)
    {
        await _outputCache.EvictByTagAsync("legal-pages", cancellationToken);
        if (!string.IsNullOrWhiteSpace(slug))
        {
            await _outputCache.EvictByTagAsync($"legal-page:{slug.Trim().ToLowerInvariant()}", cancellationToken);
        }
        _statsCache.InvalidateTags(StatsCacheTags.LegalPages, StatsCacheTags.Audit);
    }

    private ActionResult ValidationErrorResponse(FluentValidation.Results.ValidationResult validation)
    {
        var errors = validation.Errors
            .GroupBy(e => ToCamelCasePath(e.PropertyName))
            .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).Distinct().ToArray());

        return UnprocessableEntity(new ValidationProblemDetails(errors)
        {
            Title = "Validation Failed",
            Detail = LegalValidationMessages.ValidationFailedTitle(),
            Status = StatusCodes.Status422UnprocessableEntity,
            Instance = HttpContext.Request.Path
        });
    }

    private ActionResult ForbiddenResult(string detail) => StatusCode(StatusCodes.Status403Forbidden, new ProblemDetails
    {
        Title = "Forbidden",
        Detail = detail,
        Status = StatusCodes.Status403Forbidden,
        Instance = HttpContext.Request.Path
    });

    private ActionResult UnpublishWarningConflict(UnpublishConfirmationRequiredException ex)
    {
        var pd = new ProblemDetails
        {
            Title = "Confirmation Required",
            Detail = ex.Message,
            Status = StatusCodes.Status409Conflict,
            Instance = HttpContext.Request.Path
        };
        pd.Extensions["requiresConfirmation"] = true;
        pd.Extensions["warningCode"] = ex.WarningCode;
        return Conflict(pd);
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
