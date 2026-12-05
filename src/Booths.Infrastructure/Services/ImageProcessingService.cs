using Booths.Application.AboutPage.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Interfaces;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Png;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;

namespace Booths.Infrastructure.Services;

public class ImageProcessingService : IImageProcessingService
{
    private const int MaxSourcePixelDimension = 10000;
    private readonly IFileStorageService _fileStorageService;

    public ImageProcessingService(IFileStorageService fileStorageService)
    {
        _fileStorageService = fileStorageService;
    }

    public async Task<ProcessedImageResult> ProcessAndSaveImageAsync(
        Stream fileStream,
        string originalFileName,
        string folder,
        int maxDimension = 1920,
        int thumbWidth = 480,
        long maxFileSizeBytes = 5 * 1024 * 1024,
        int minWidth = 0,
        int minHeight = 0,
        CancellationToken cancellationToken = default)
    {
        if (fileStream == null)
        {
            throw new BusinessRuleException("لم يتم إرفاق ملف صورة.", "ImageRequired");
        }

        using var memoryBuffer = new MemoryStream();
        await fileStream.CopyToAsync(memoryBuffer, cancellationToken);

        if (memoryBuffer.Length == 0)
        {
            throw new BusinessRuleException("ملف الصورة فارغ.", "EmptyFile");
        }

        if (memoryBuffer.Length > maxFileSizeBytes)
        {
            var maxMb = maxFileSizeBytes / (1024 * 1024);
            throw new BusinessRuleException(
                $"حجم الصورة يتجاوز الحد الأقصى المسموح ({maxMb} ميجابايت).",
                "FileSizeExceeded");
        }

        memoryBuffer.Position = 0;

        SixLabors.ImageSharp.Formats.IImageFormat? detectedFormat;
        try
        {
            detectedFormat = await Image.DetectFormatAsync(memoryBuffer, cancellationToken);
        }
        catch (UnknownImageFormatException)
        {
            detectedFormat = null;
        }

        if (detectedFormat is null ||
            (detectedFormat != JpegFormat.Instance &&
             detectedFormat != PngFormat.Instance &&
             detectedFormat != WebpFormat.Instance))
        {
            throw new BusinessRuleException(
                "صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP.",
                "InvalidImageFormat");
        }

        memoryBuffer.Position = 0;
        Image loadedImage;
        try
        {
            loadedImage = await Image.LoadAsync(memoryBuffer, cancellationToken);
        }
        catch (Exception ex) when (ex is UnknownImageFormatException || ex is InvalidImageContentException)
        {
            throw new BusinessRuleException("تعذر قراءة الصورة، قد يكون الملف تالفاً أو مزيفاً.", "InvalidImageContent");
        }

        using (loadedImage)
        {
            if (loadedImage.Width <= 0 || loadedImage.Height <= 0 ||
                loadedImage.Width > MaxSourcePixelDimension || loadedImage.Height > MaxSourcePixelDimension)
            {
                throw new BusinessRuleException("أبعاد الصورة غير صالحة أو كبيرة جداً.", "InvalidImageDimensions");
            }

            // Auto-orient before stripping metadata so mobile photos remain upright
            loadedImage.Mutate(x => x.AutoOrient());
            loadedImage.Metadata.ExifProfile = null;

            if ((minWidth > 0 && loadedImage.Width < minWidth) ||
                (minHeight > 0 && loadedImage.Height < minHeight))
            {
                throw new BusinessRuleException(
                    $"أبعاد الصورة أصغر من الحد الأدنى المطلوب ({minWidth}×{minHeight} بكسل).",
                    "ImageDimensionsTooSmall");
            }
            loadedImage.Metadata.XmpProfile = null;
            loadedImage.Metadata.IptcProfile = null;

            int finalWidth;
            int finalHeight;
            using var fullStream = new MemoryStream();
            using (var mainImage = loadedImage.Clone(ctx =>
                   {
                       if (loadedImage.Width > maxDimension || loadedImage.Height > maxDimension)
                       {
                           ctx.Resize(new ResizeOptions
                           {
                               Size = new Size(maxDimension, maxDimension),
                               Mode = ResizeMode.Max
                           });
                       }
                   }))
            {
                finalWidth = mainImage.Width;
                finalHeight = mainImage.Height;
                await mainImage.SaveAsWebpAsync(fullStream, cancellationToken);
            }

            var processedSize = fullStream.Length;
            fullStream.Position = 0;

            using var thumbStream = new MemoryStream();
            using (var thumbImage = loadedImage.Clone(ctx =>
                   {
                       if (loadedImage.Width > thumbWidth || loadedImage.Height > thumbWidth)
                       {
                           ctx.Resize(new ResizeOptions
                           {
                               Size = new Size(thumbWidth, thumbWidth),
                               Mode = ResizeMode.Max
                           });
                       }
                   }))
            {
                await thumbImage.SaveAsWebpAsync(thumbStream, cancellationToken);
            }

            thumbStream.Position = 0;

            var sanitizedFolder = folder.Trim('/');
            var safeBaseName = Path.GetFileNameWithoutExtension(originalFileName);
            if (string.IsNullOrWhiteSpace(safeBaseName))
            {
                safeBaseName = "image";
            }

            var fullUrl = await _fileStorageService.SaveFileAsync(
                fullStream,
                $"{safeBaseName}.webp",
                sanitizedFolder,
                cancellationToken);

            var thumbUrl = await _fileStorageService.SaveFileAsync(
                thumbStream,
                $"{safeBaseName}-thumb.webp",
                $"{sanitizedFolder}/thumbs",
                cancellationToken);

            return new ProcessedImageResult(fullUrl, thumbUrl, finalWidth, finalHeight, processedSize);
        }
    }

    public async Task DeleteProcessedImageAsync(
        string? imageUrl,
        string? thumbUrl,
        CancellationToken cancellationToken = default)
    {
        if (!string.IsNullOrWhiteSpace(imageUrl))
        {
            await _fileStorageService.DeleteFileAsync(imageUrl, cancellationToken);
        }

        if (!string.IsNullOrWhiteSpace(thumbUrl) && !string.Equals(thumbUrl, imageUrl, StringComparison.OrdinalIgnoreCase))
        {
            await _fileStorageService.DeleteFileAsync(thumbUrl, cancellationToken);
        }
    }
}
