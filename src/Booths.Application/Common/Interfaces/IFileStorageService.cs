namespace Booths.Application.Common.Interfaces;

public interface IFileStorageService
{
    /// <summary>
    /// Saves a file stream to the local wwwroot storage under the specified sub-folder.
    /// </summary>
    /// <param name="fileStream">Stream containing file bytes</param>
    /// <param name="originalFileName">Original file name (for extension & validation)</param>
    /// <param name="subFolder">Subfolder within uploads (e.g. "exhibitions/covers", "exhibitions/logos")</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Relative URL to the saved file (e.g. "/uploads/exhibitions/covers/abc.webp")</returns>
    Task<string> SaveFileAsync(Stream fileStream, string originalFileName, string subFolder, CancellationToken cancellationToken = default);

    /// <summary>
    /// Deletes a file from the local wwwroot storage if it exists.
    /// </summary>
    /// <param name="fileUrl">Relative URL of the file (e.g. "/uploads/exhibitions/covers/abc.webp")</param>
    /// <param name="cancellationToken">Cancellation token</param>
    Task DeleteFileAsync(string? fileUrl, CancellationToken cancellationToken = default);
}
