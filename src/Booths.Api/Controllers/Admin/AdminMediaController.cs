using Booths.Application.Auth.Constants;
using Booths.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/media")]
[Authorize(Policy = Permissions.Exhibitions.Write)]
public class AdminMediaController : ControllerBase
{
    private readonly IFileStorageService _fileStorageService;
    private readonly ILogger<AdminMediaController> _logger;

    private const long MaxFileSizeInBytes = 15 * 1024 * 1024; // 15 MB

    public AdminMediaController(
        IFileStorageService fileStorageService,
        ILogger<AdminMediaController> logger)
    {
        _fileStorageService = fileStorageService;
        _logger = logger;
    }

    /// <summary>
    /// Admin: Upload a single image/file from the local device and save to wwwroot/uploads/{folder}.
    /// </summary>
    /// <param name="file">The file uploaded from the local machine</param>
    /// <param name="folder">Sub-folder category (e.g. "exhibitions", "exhibitions/logos", "exhibitions/covers", "exhibitions/floorplans")</param>
    /// <param name="cancellationToken">Cancellation token</param>
    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(MediaUploadResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<MediaUploadResponse>> Upload(
        IFormFile? file,
        [FromQuery] string folder = "exhibitions",
        CancellationToken cancellationToken = default)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "No file provided",
                Detail = "Please select a file to upload from your device.",
                Status = StatusCodes.Status400BadRequest,
                Instance = HttpContext.Request.Path
            });
        }

        if (file.Length > MaxFileSizeInBytes)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "File size exceeds limit",
                Detail = $"File size cannot exceed {MaxFileSizeInBytes / (1024 * 1024)} MB.",
                Status = StatusCodes.Status400BadRequest,
                Instance = HttpContext.Request.Path
            });
        }

        var extension = Path.GetExtension(file.FileName)?.ToLowerInvariant();
        var isBrochureFolder = folder.StartsWith("exhibitions/brochures", StringComparison.OrdinalIgnoreCase);

        if (isBrochureFolder || extension == ".pdf")
        {
            const long maxPdfSize = 10 * 1024 * 1024; // 10 MB
            if (file.Length > maxPdfSize)
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "PDF size exceeds limit",
                    Detail = "Brochure PDF size cannot exceed 10 MB.",
                    Status = StatusCodes.Status400BadRequest,
                    Instance = HttpContext.Request.Path
                });
            }

            if (extension != ".pdf" || !string.Equals(file.ContentType, "application/pdf", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Invalid PDF file",
                    Detail = "Only valid PDF files (application/pdf) are allowed for brochures.",
                    Status = StatusCodes.Status400BadRequest,
                    Instance = HttpContext.Request.Path
                });
            }

            await using var sigStream = file.OpenReadStream();
            var header = new byte[5];
            var bytesRead = await sigStream.ReadAsync(header.AsMemory(0, 5), cancellationToken);
            if (bytesRead < 5 || header[0] != 0x25 || header[1] != 0x50 || header[2] != 0x44 || header[3] != 0x46 || header[4] != 0x2D)
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Invalid PDF signature",
                    Detail = "The uploaded file does not have a valid PDF signature (%PDF-).",
                    Status = StatusCodes.Status400BadRequest,
                    Instance = HttpContext.Request.Path
                });
            }
        }

        try
        {
            using var stream = file.OpenReadStream();
            var relativeUrl = await _fileStorageService.SaveFileAsync(
                stream, 
                file.FileName, 
                folder, 
                cancellationToken);

            return Ok(new MediaUploadResponse
            {
                Url = relativeUrl,
                OriginalName = file.FileName,
                Size = file.Length,
                ContentType = file.ContentType
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid file type",
                Detail = ex.Message,
                Status = StatusCodes.Status400BadRequest,
                Instance = HttpContext.Request.Path
            });
        }
    }

    /// <summary>
    /// Admin: Upload multiple images (e.g. for photo gallery) from the local device at once.
    /// </summary>
    [HttpPost("upload-multiple")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(MultipleMediaUploadResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<MultipleMediaUploadResponse>> UploadMultiple(
        List<IFormFile>? files,
        [FromQuery] string folder = "exhibitions/gallery",
        CancellationToken cancellationToken = default)
    {
        if (files == null || files.Count == 0)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "No files provided",
                Detail = "Please select at least one file to upload from your device.",
                Status = StatusCodes.Status400BadRequest,
                Instance = HttpContext.Request.Path
            });
        }

        var uploaded = new List<MediaUploadResponse>();

        foreach (var file in files)
        {
            if (file.Length == 0 || file.Length > MaxFileSizeInBytes)
                continue;

            try
            {
                using var stream = file.OpenReadStream();
                var relativeUrl = await _fileStorageService.SaveFileAsync(
                    stream, 
                    file.FileName, 
                    folder, 
                    cancellationToken);

                uploaded.Add(new MediaUploadResponse
                {
                    Url = relativeUrl,
                    OriginalName = file.FileName,
                    Size = file.Length,
                    ContentType = file.ContentType
                });
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to upload file '{FileName}'", file.FileName);
            }
        }

        return Ok(new MultipleMediaUploadResponse
        {
            Urls = uploaded.Select(u => u.Url).ToList(),
            Files = uploaded
        });
    }

    /// <summary>
    /// Admin: Delete a file from wwwroot storage.
    /// </summary>
    [HttpDelete]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> DeleteFile([FromQuery] string url, CancellationToken cancellationToken)
    {
        await _fileStorageService.DeleteFileAsync(url, cancellationToken);
        return Ok(new { message = "File deleted successfully or does not exist." });
    }
}

public class MediaUploadResponse
{
    public string Url { get; set; } = null!;
    public string OriginalName { get; set; } = null!;
    public long Size { get; set; }
    public string? ContentType { get; set; }
}

public class MultipleMediaUploadResponse
{
    public List<string> Urls { get; set; } = new();
    public List<MediaUploadResponse> Files { get; set; } = new();
}
