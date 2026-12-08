using System.Security.Claims;
using Booths.Application.AboutPage.Interfaces;
using Booths.Application.Auth.Constants;
using Booths.Application.HomeSections.Dtos;
using Booths.Application.HomeSections.Interfaces;
using Booths.Application.Statistics.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/site/sections")]
[Authorize(Policy = Permissions.SiteContent.Manage)]
[Produces("application/json")]
public class AdminHomeSectionsController : ControllerBase
{
    private readonly IHomeSectionsService _service;
    private readonly IImageProcessingService _imageProcessingService;
    private readonly IOutputCacheStore _outputCache;
    private readonly IStatsCache _statsCache;
    private readonly IValidator<UpdateHomeServicesSectionRequest> _servicesValidator;
    private readonly IValidator<UpdateSectionSettingsRequest> _sectionSettingsValidator;
    private readonly IValidator<UpsertTestimonialRequest> _testimonialValidator;
    private readonly IValidator<UpdateGallerySectionRequest> _galleryValidator;
    private readonly IValidator<UpdateHomeContactCtaRequest> _ctaValidator;
    private readonly IValidator<UpdateHomeStatsSectionRequest> _statsValidator;

    public AdminHomeSectionsController(
        IHomeSectionsService service,
        IImageProcessingService imageProcessingService,
        IOutputCacheStore outputCache,
        IStatsCache statsCache,
        IValidator<UpdateHomeServicesSectionRequest> servicesValidator,
        IValidator<UpdateSectionSettingsRequest> sectionSettingsValidator,
        IValidator<UpsertTestimonialRequest> testimonialValidator,
        IValidator<UpdateGallerySectionRequest> galleryValidator,
        IValidator<UpdateHomeContactCtaRequest> ctaValidator,
        IValidator<UpdateHomeStatsSectionRequest> statsValidator)
    {
        _service = service;
        _imageProcessingService = imageProcessingService;
        _outputCache = outputCache;
        _statsCache = statsCache;
        _servicesValidator = servicesValidator;
        _sectionSettingsValidator = sectionSettingsValidator;
        _testimonialValidator = testimonialValidator;
        _galleryValidator = galleryValidator;
        _ctaValidator = ctaValidator;
        _statsValidator = statsValidator;
    }

    // =====================================
    // SERVICES
    // =====================================

    [HttpGet("services")]
    [ProducesResponseType(typeof(AdminHomeServicesSectionDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminHomeServicesSectionDto>> GetServices(CancellationToken cancellationToken)
    {
        var dto = await _service.GetAdminServicesAsync(cancellationToken);
        Response.Headers.ETag = $"\"{dto.Section.RowVersion}\"";
        return Ok(dto);
    }

    [HttpPut("services")]
    [ProducesResponseType(typeof(AdminHomeServicesSectionDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminHomeServicesSectionDto>> UpdateServices(
        [FromBody] UpdateHomeServicesSectionRequest request,
        CancellationToken cancellationToken)
    {
        var invalid = await ValidateAsync(_servicesValidator, request, cancellationToken);
        if (invalid != null) return invalid;

        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _service.UpdateServicesAsync(
            request, Request.Headers.IfMatch.FirstOrDefault(), userId, email, ip, ua, cancellationToken);

        await EvictTagsAsync(cancellationToken, "home-services", "home-sections");
        Response.Headers.ETag = $"\"{updated.Section.RowVersion}\"";
        return Ok(updated);
    }

    // =====================================
    // TESTIMONIALS
    // =====================================

    [HttpGet("testimonials")]
    [ProducesResponseType(typeof(AdminTestimonialsSectionDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminTestimonialsSectionDto>> GetTestimonials(CancellationToken cancellationToken)
    {
        var dto = await _service.GetAdminTestimonialsAsync(cancellationToken);
        Response.Headers.ETag = $"\"{dto.Section.RowVersion}\"";
        return Ok(dto);
    }

    [HttpPut("testimonials/settings")]
    [ProducesResponseType(typeof(AdminSectionMetaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminSectionMetaDto>> UpdateTestimonialsSettings(
        [FromBody] UpdateSectionSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var invalid = await ValidateAsync(_sectionSettingsValidator, request, cancellationToken);
        if (invalid != null) return invalid;

        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _service.UpdateTestimonialsSectionSettingsAsync(
            request, Request.Headers.IfMatch.FirstOrDefault(), userId, email, ip, ua, cancellationToken);

        await EvictTagsAsync(cancellationToken, "home-testimonials", "home-sections");
        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    [HttpPost("testimonials")]
    [ProducesResponseType(typeof(AdminTestimonialDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminTestimonialDto>> CreateTestimonial(
        [FromBody] UpsertTestimonialRequest request,
        CancellationToken cancellationToken)
    {
        var invalid = await ValidateAsync(_testimonialValidator, request, cancellationToken);
        if (invalid != null) return invalid;

        var (userId, email, ip, ua) = GetCallerContext();
        var created = await _service.CreateTestimonialAsync(request, userId, email, ip, ua, cancellationToken);

        await EvictTagsAsync(cancellationToken, "home-testimonials", "home-cta", "home-sections");
        Response.Headers.ETag = $"\"{created.RowVersion}\"";
        return Created(string.Empty, created);
    }

    [HttpPut("testimonials/{id:guid}")]
    [ProducesResponseType(typeof(AdminTestimonialDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminTestimonialDto>> UpdateTestimonial(
        [FromRoute] Guid id,
        [FromBody] UpsertTestimonialRequest request,
        CancellationToken cancellationToken)
    {
        var invalid = await ValidateAsync(_testimonialValidator, request, cancellationToken);
        if (invalid != null) return invalid;

        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _service.UpdateTestimonialAsync(
            id, request, Request.Headers.IfMatch.FirstOrDefault(), userId, email, ip, ua, cancellationToken);

        await EvictTagsAsync(cancellationToken, "home-testimonials", "home-cta", "home-sections");
        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    [HttpDelete("testimonials/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> DeleteTestimonial(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetCallerContext();
        await _service.DeleteTestimonialAsync(id, userId, email, ip, ua, cancellationToken);
        await EvictTagsAsync(cancellationToken, "home-testimonials", "home-cta", "home-sections");
        return NoContent();
    }

    [HttpPost("testimonials/reorder")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ReorderTestimonials(
        [FromBody] ReorderItemsRequest request,
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetCallerContext();
        await _service.ReorderTestimonialsAsync(request, userId, email, ip, ua, cancellationToken);
        await EvictTagsAsync(cancellationToken, "home-testimonials", "home-sections");
        return NoContent();
    }

    [HttpPost("testimonials/avatar")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UploadAvatar(IFormFile? file, CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new ProblemDetails { Title = "No file", Detail = "يرجى اختيار صورة.", Status = 400 });
        }

        await using var stream = file.OpenReadStream();
        var processed = await _imageProcessingService.ProcessAndSaveImageAsync(
            stream, file.FileName, "testimonials/avatars", maxDimension: 512, thumbWidth: 200, cancellationToken: cancellationToken);

        return Ok(new { url = processed.Url, thumbUrl = processed.ThumbUrl, width = processed.Width, height = processed.Height });
    }

    // =====================================
    // GALLERY
    // =====================================

    [HttpGet("gallery")]
    [ProducesResponseType(typeof(AdminGallerySectionDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminGallerySectionDto>> GetGallery(CancellationToken cancellationToken)
    {
        var dto = await _service.GetAdminGalleryAsync(cancellationToken);
        Response.Headers.ETag = $"\"{dto.Section.RowVersion}\"";
        return Ok(dto);
    }

    [HttpPut("gallery")]
    [ProducesResponseType(typeof(AdminGallerySectionDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminGallerySectionDto>> UpdateGallery(
        [FromBody] UpdateGallerySectionRequest request,
        CancellationToken cancellationToken)
    {
        var invalid = await ValidateAsync(_galleryValidator, request, cancellationToken);
        if (invalid != null) return invalid;

        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _service.UpdateGalleryAsync(
            request, Request.Headers.IfMatch.FirstOrDefault(), userId, email, ip, ua, cancellationToken);

        await EvictTagsAsync(cancellationToken, "home-gallery", "home-sections");
        Response.Headers.ETag = $"\"{updated.Section.RowVersion}\"";
        return Ok(updated);
    }

    [HttpPost("gallery/upload")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(List<AdminGalleryImageDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<AdminGalleryImageDto>>> UploadGalleryImages(
        [FromForm] List<IFormFile> files,
        CancellationToken cancellationToken)
    {
        if (files == null || files.Count == 0)
        {
            return BadRequest(new ProblemDetails { Title = "No files", Detail = "يرجى اختيار صورة واحدة على الأقل.", Status = 400 });
        }

        var (userId, email, ip, ua) = GetCallerContext();
        var created = new List<AdminGalleryImageDto>();

        foreach (var file in files)
        {
            if (file.Length == 0) continue;
            await using var stream = file.OpenReadStream();
            var processed = await _imageProcessingService.ProcessAndSaveImageAsync(
                stream, file.FileName, "home-gallery", maxDimension: 1920, thumbWidth: 480, cancellationToken: cancellationToken);

            var dto = await _service.AddUploadedGalleryImageAsync(
                processed.Url, processed.ThumbUrl, processed.Width, processed.Height,
                userId, email, ip, ua, cancellationToken);
            created.Add(dto);
        }

        await EvictTagsAsync(cancellationToken, "home-gallery", "home-sections");
        return Ok(created);
    }

    [HttpDelete("gallery/images/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteGalleryImage(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetCallerContext();
        await _service.DeleteGalleryImageAsync(id, userId, email, ip, ua, cancellationToken);
        await EvictTagsAsync(cancellationToken, "home-gallery", "home-sections");
        return NoContent();
    }

    // =====================================
    // CONTACT CTA
    // =====================================

    [HttpGet("contact-cta")]
    [ProducesResponseType(typeof(AdminHomeContactCtaDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminHomeContactCtaDto>> GetContactCta(CancellationToken cancellationToken)
    {
        var dto = await _service.GetAdminContactCtaAsync(cancellationToken);
        Response.Headers.ETag = $"\"{dto.RowVersion}\"";
        return Ok(dto);
    }

    [HttpPut("contact-cta")]
    [ProducesResponseType(typeof(AdminHomeContactCtaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminHomeContactCtaDto>> UpdateContactCta(
        [FromBody] UpdateHomeContactCtaRequest request,
        CancellationToken cancellationToken)
    {
        var invalid = await ValidateAsync(_ctaValidator, request, cancellationToken);
        if (invalid != null) return invalid;

        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _service.UpdateContactCtaAsync(
            request, Request.Headers.IfMatch.FirstOrDefault(), userId, email, ip, ua, cancellationToken);

        await EvictTagsAsync(cancellationToken, "home-cta", "home-sections");
        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    // =====================================
    // HELPERS
    // =====================================

    // =====================================
    // STATS
    // =====================================

    [HttpGet("stats")]
    [ProducesResponseType(typeof(AdminHomeStatsSectionDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminHomeStatsSectionDto>> GetStats(CancellationToken cancellationToken)
    {
        var dto = await _service.GetAdminStatsAsync(cancellationToken);
        Response.Headers.ETag = $"\"{dto.RowVersion}\"";
        return Ok(dto);
    }

    [HttpPut("stats")]
    [ProducesResponseType(typeof(AdminHomeStatsSectionDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminHomeStatsSectionDto>> UpdateStats(
        [FromBody] UpdateHomeStatsSectionRequest request,
        CancellationToken cancellationToken)
    {
        var invalid = await ValidateAsync(_statsValidator, request, cancellationToken);
        if (invalid != null) return invalid;

        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _service.UpdateStatsAsync(
            request, Request.Headers.IfMatch.FirstOrDefault(), userId, email, ip, ua, cancellationToken);

        await EvictTagsAsync(cancellationToken, "home-stats", "home-sections");
        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    private async Task<ActionResult?> ValidateAsync<T>(IValidator<T> validator, T instance, CancellationToken ct)
    {
        var result = await validator.ValidateAsync(instance, ct);
        if (result.IsValid) return null;

        var errors = result.Errors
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

    private async Task EvictTagsAsync(CancellationToken ct, params string[] tags)
    {
        foreach (var tag in tags)
        {
            await _outputCache.EvictByTagAsync(tag, ct);
        }
        _statsCache.InvalidateTags(StatsCacheTags.HomeSections, StatsCacheTags.ServicePages, StatsCacheTags.Audit);
    }

    private (Guid? userId, string? email, string ip, string ua) GetCallerContext()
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
        if (string.IsNullOrEmpty(propertyName)) return propertyName;
        var parts = propertyName.Split('.');
        for (int i = 0; i < parts.Length; i++)
        {
            if (parts[i].Length > 0 && char.IsUpper(parts[i][0]))
            {
                parts[i] = char.ToLowerInvariant(parts[i][0]) + parts[i][1..];
            }
        }
        return string.Join('.', parts);
    }
}
