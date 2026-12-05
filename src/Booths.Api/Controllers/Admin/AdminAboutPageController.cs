using System.Globalization;
using System.Security.Claims;
using Booths.Application.AboutPage.Dtos;
using Booths.Application.AboutPage.Interfaces;
using Booths.Application.Auth.Constants;
using Booths.Application.Common.Exceptions;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/pages/about")]
[Authorize(Policy = Permissions.AboutPage.Manage)]
[Produces("application/json")]
public class AdminAboutPageController : ControllerBase
{
    private readonly IAboutPageService _aboutPageService;
    private readonly IImageProcessingService _imageProcessingService;
    private readonly IValidator<UpdateAboutPageRequest> _validator;

    public AdminAboutPageController(
        IAboutPageService aboutPageService,
        IImageProcessingService imageProcessingService,
        IValidator<UpdateAboutPageRequest> validator)
    {
        _aboutPageService = aboutPageService;
        _imageProcessingService = imageProcessingService;
        _validator = validator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(AdminAboutPageDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminAboutPageDto>> Get(CancellationToken cancellationToken)
    {
        var dto = await _aboutPageService.GetAdminAsync(cancellationToken);
        Response.Headers.ETag = $"\"{dto.RowVersion}\"";
        return Ok(dto);
    }

    [HttpPut]
    [ProducesResponseType(typeof(AdminAboutPageDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status412PreconditionFailed)]
    public async Task<ActionResult<AdminAboutPageDto>> Update(
        [FromBody] UpdateAboutPageRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());

            return UnprocessableEntity(new ValidationProblemDetails(errors)
            {
                Title = "Validation Failed",
                Detail = "One or more validation errors occurred.",
                Status = StatusCodes.Status422UnprocessableEntity,
                Instance = HttpContext.Request.Path
            });
        }

        var (userId, email, ip, ua) = GetCallerContext();
        var ifMatch = Request.Headers.IfMatch.FirstOrDefault();

        var updated = await _aboutPageService.UpdateAsync(
            request, ifMatch, userId, email, ip, ua, cancellationToken);

        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    [HttpPost("publish")]
    [ProducesResponseType(typeof(AdminAboutPageDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AdminAboutPageDto>> Publish(CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _aboutPageService.PublishAsync(userId, email, ip, ua, cancellationToken);
        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    [HttpPost("unpublish")]
    [ProducesResponseType(typeof(AdminAboutPageDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminAboutPageDto>> Unpublish(CancellationToken cancellationToken)
    {
        var (userId, email, ip, ua) = GetCallerContext();
        var updated = await _aboutPageService.UnpublishAsync(userId, email, ip, ua, cancellationToken);
        Response.Headers.ETag = $"\"{updated.RowVersion}\"";
        return Ok(updated);
    }

    [HttpGet("preview")]
    [ProducesResponseType(typeof(PublicAboutPageDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicAboutPageDto>> Preview(
        [FromQuery] string? lang,
        CancellationToken cancellationToken)
    {
        var locale = ResolveLocale(lang);
        var dto = await _aboutPageService.GetPreviewAsync(locale, cancellationToken);
        return Ok(dto);
    }

    [HttpPost("images")]
    [EnableRateLimiting("about-media-upload")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(AboutImageUploadResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AboutImageUploadResponse>> UploadImage(
        IFormFile? file,
        [FromQuery] string slot = "gallery",
        CancellationToken cancellationToken = default)
    {
        if (file == null || file.Length == 0)
        {
            return UnprocessableEntity(new ProblemDetails
            {
                Title = "No file provided",
                Detail = "يرجى اختيار صورة من جهازك.",
                Status = StatusCodes.Status422UnprocessableEntity,
                Instance = HttpContext.Request.Path
            });
        }

        var folder = slot.Trim().ToLowerInvariant() switch
        {
            "hero" => "about/hero",
            "story" => "about/story",
            _ => "about/gallery"
        };

        await using var stream = file.OpenReadStream();
        var result = await _imageProcessingService.ProcessAndSaveImageAsync(
            stream,
            file.FileName,
            folder,
            maxDimension: 1920,
            thumbWidth: 480,
            maxFileSizeBytes: AboutPageConstants.MaxImageSizeBytes,
            cancellationToken: cancellationToken);

        return Ok(new AboutImageUploadResponse
        {
            Url = result.Url,
            ThumbUrl = result.ThumbUrl,
            Width = result.Width,
            Height = result.Height,
            OriginalName = file.FileName,
            Size = result.ProcessedSizeBytes
        });
    }

    [HttpPost("images/multiple")]
    [EnableRateLimiting("about-media-upload")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(AboutMultipleImageUploadResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AboutMultipleImageUploadResponse>> UploadMultipleImages(
        List<IFormFile>? files,
        CancellationToken cancellationToken = default)
    {
        if (files == null || files.Count == 0)
        {
            return UnprocessableEntity(new ProblemDetails
            {
                Title = "No files provided",
                Detail = "يرجى اختيار صورة واحدة على الأقل.",
                Status = StatusCodes.Status422UnprocessableEntity,
                Instance = HttpContext.Request.Path
            });
        }

        var uploaded = new List<AboutImageUploadResponse>();
        var errors = new List<AboutUploadFileError>();

        foreach (var file in files)
        {
            try
            {
                await using var stream = file.OpenReadStream();
                var result = await _imageProcessingService.ProcessAndSaveImageAsync(
                    stream,
                    file.FileName,
                    "about/gallery",
                    maxDimension: 1920,
                    thumbWidth: 480,
                    maxFileSizeBytes: AboutPageConstants.MaxImageSizeBytes,
                    cancellationToken: cancellationToken);

                uploaded.Add(new AboutImageUploadResponse
                {
                    Url = result.Url,
                    ThumbUrl = result.ThumbUrl,
                    Width = result.Width,
                    Height = result.Height,
                    OriginalName = file.FileName,
                    Size = result.ProcessedSizeBytes
                });
            }
            catch (BusinessRuleException ex)
            {
                errors.Add(new AboutUploadFileError(file.FileName, ex.Message));
            }
            catch (Exception)
            {
                errors.Add(new AboutUploadFileError(file.FileName, "فشلت معالجة الصورة."));
            }
        }

        return Ok(new AboutMultipleImageUploadResponse
        {
            Uploaded = uploaded,
            Errors = errors
        });
    }

    [HttpDelete("images")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> DeleteImage(
        [FromQuery] string url,
        [FromQuery] string? thumbUrl,
        CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(url) && !url.StartsWith("/uploads/about/", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid path",
                Detail = "Only About page uploaded images can be deleted from this endpoint.",
                Status = StatusCodes.Status400BadRequest,
                Instance = HttpContext.Request.Path
            });
        }

        await _imageProcessingService.DeleteProcessedImageAsync(url, thumbUrl, cancellationToken);
        return Ok(new { message = "تم حذف الصورة بنجاح." });
    }

    private (Guid? UserId, string? Email, string IpAddress, string UserAgent) GetCallerContext()
    {
        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        Guid? userId = Guid.TryParse(idStr, out var parsed) ? parsed : null;
        var email = User.FindFirstValue(ClaimTypes.Email) ?? User.Identity?.Name;
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var ua = Request.Headers.UserAgent.ToString();
        if (string.IsNullOrWhiteSpace(ua)) ua = "unknown";
        return (userId, email, ip, ua);
    }

    private static string ResolveLocale(string? lang)
    {
        if (!string.IsNullOrWhiteSpace(lang))
        {
            var normalized = lang.Trim().ToLowerInvariant();
            if (normalized is "ar" or "en" or "tr") return normalized;
        }

        var culture = CultureInfo.CurrentCulture.TwoLetterISOLanguageName.ToLowerInvariant();
        return culture is "ar" or "en" or "tr" ? culture : "ar";
    }
}

public class AboutMultipleImageUploadResponse
{
    public List<AboutImageUploadResponse> Uploaded { get; set; } = new();
    public List<AboutUploadFileError> Errors { get; set; } = new();
}

public record AboutUploadFileError(string FileName, string Message);
