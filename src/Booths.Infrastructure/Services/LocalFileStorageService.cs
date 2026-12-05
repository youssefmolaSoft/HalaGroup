using Booths.Application.Common.Interfaces;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Logging;

namespace Booths.Infrastructure.Services;

public class LocalFileStorageService : IFileStorageService
{
    private readonly IWebHostEnvironment _environment;
    private readonly ILogger<LocalFileStorageService> _logger;

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif", ".pdf"
    };

    public LocalFileStorageService(
        IWebHostEnvironment environment,
        ILogger<LocalFileStorageService> logger)
    {
        _environment = environment;
        _logger = logger;
    }

    public async Task<string> SaveFileAsync(
        Stream fileStream, 
        string originalFileName, 
        string subFolder, 
        CancellationToken cancellationToken = default)
    {
        if (fileStream == null)
            throw new ArgumentNullException(nameof(fileStream), "File stream cannot be null.");

        var extension = Path.GetExtension(originalFileName)?.ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
        {
            throw new ArgumentException(
                $"File extension '{extension}' is not allowed. Allowed types: {string.Join(", ", AllowedExtensions)}",
                nameof(originalFileName));
        }

        // Resolve wwwroot path
        var webRoot = _environment.WebRootPath;
        if (string.IsNullOrWhiteSpace(webRoot))
        {
            webRoot = Path.Combine(_environment.ContentRootPath, "wwwroot");
        }

        // Sanitize subFolder to prevent directory traversal
        var folderParts = subFolder.Split(new[] { '/', '\\' }, StringSplitOptions.RemoveEmptyEntries)
            .Where(p => p != ".." && p != "." && !string.IsNullOrWhiteSpace(p));
        var sanitizedFolder = Path.Combine(folderParts.ToArray());

        var targetDirectory = Path.Combine(webRoot, "uploads", sanitizedFolder);
        if (!Directory.Exists(targetDirectory))
        {
            Directory.CreateDirectory(targetDirectory);
        }

        // Generate unique collision-free filename
        var uniqueFileName = $"{Guid.NewGuid():N}{extension}";
        var physicalPath = Path.Combine(targetDirectory, uniqueFileName);

        using (var output = new FileStream(physicalPath, FileMode.Create, FileAccess.Write, FileShare.None, 4096, useAsync: true))
        {
            if (fileStream.CanSeek && fileStream.Position > 0)
            {
                fileStream.Position = 0;
            }
            await fileStream.CopyToAsync(output, cancellationToken);
        }

        var relativeUrl = $"/uploads/{sanitizedFolder.Replace('\\', '/')}/{uniqueFileName}";
        _logger.LogInformation("Saved uploaded file '{OriginalFileName}' to '{PhysicalPath}', relative URL: '{RelativeUrl}'",
            originalFileName, physicalPath, relativeUrl);

        return relativeUrl;
    }

    public Task DeleteFileAsync(string? fileUrl, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(fileUrl))
            return Task.CompletedTask;

        try
        {
            var webRoot = _environment.WebRootPath;
            if (string.IsNullOrWhiteSpace(webRoot))
            {
                webRoot = Path.Combine(_environment.ContentRootPath, "wwwroot");
            }

            var cleanUrl = fileUrl.TrimStart('/', '\\');
            var physicalPath = Path.GetFullPath(Path.Combine(webRoot, cleanUrl));

            // Security check: ensure path stays inside webRoot
            var normalizedWebRoot = Path.GetFullPath(webRoot);
            if (physicalPath.StartsWith(normalizedWebRoot, StringComparison.OrdinalIgnoreCase) && File.Exists(physicalPath))
            {
                File.Delete(physicalPath);
                _logger.LogInformation("Deleted physical file: '{PhysicalPath}'", physicalPath);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to delete physical file for URL '{FileUrl}'", fileUrl);
        }

        return Task.CompletedTask;
    }
}
