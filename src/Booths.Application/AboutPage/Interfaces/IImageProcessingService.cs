namespace Booths.Application.AboutPage.Interfaces;

public record ProcessedImageResult(
    string Url,
    string ThumbUrl,
    int Width,
    int Height,
    long ProcessedSizeBytes);

public interface IImageProcessingService
{
    Task<ProcessedImageResult> ProcessAndSaveImageAsync(
        Stream fileStream,
        string originalFileName,
        string folder,
        int maxDimension = 1920,
        int thumbWidth = 480,
        long maxFileSizeBytes = 5 * 1024 * 1024,
        int minWidth = 0,
        int minHeight = 0,
        CancellationToken cancellationToken = default);

    Task DeleteProcessedImageAsync(
        string? imageUrl,
        string? thumbUrl,
        CancellationToken cancellationToken = default);
}
