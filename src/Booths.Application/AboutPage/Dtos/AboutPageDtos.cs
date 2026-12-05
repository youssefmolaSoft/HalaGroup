namespace Booths.Application.AboutPage.Dtos;

public static class AboutPageConstants
{
    public const int MaxValues = 8;
    public const int MaxGalleryImages = 24;
    public const long MaxImageSizeBytes = 5 * 1024 * 1024; // 5 MB

    public static readonly IReadOnlyList<string> SupportedLocales = new[] { "ar", "en", "tr" };

    public static readonly IReadOnlyList<string> AllowedIconKeys = new[]
    {
        "award",
        "compass",
        "shield",
        "handshake",
        "lightbulb",
        "globe",
        "users",
        "sparkles"
    };
}

// =====================================
// Public DTOs
// =====================================

public class PublicAboutPageDto
{
    public string ResolvedLocale { get; set; } = "ar";
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public string? Story { get; set; }
    public string? Vision { get; set; }
    public string? Mission { get; set; }
    public string? HeroImageUrl { get; set; }
    public string? StoryImageUrl { get; set; }
    public List<PublicAboutValueDto> Values { get; set; } = new();
    public List<PublicAboutGalleryImageDto> Gallery { get; set; } = new();
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

public class PublicAboutValueDto
{
    public Guid Id { get; set; }
    public string IconKey { get; set; } = "award";
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class PublicAboutGalleryImageDto
{
    public Guid Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string ThumbUrl { get; set; } = string.Empty;
    public int Width { get; set; }
    public int Height { get; set; }
    public string AltText { get; set; } = string.Empty;
    public string? Caption { get; set; }
}

// =====================================
// Admin DTOs & Requests
// =====================================

public class AdminAboutPageDto
{
    public Guid Id { get; set; }
    public bool IsPublished { get; set; }
    public string? HeroImageUrl { get; set; }
    public string? HeroThumbUrl { get; set; }
    public string? StoryImageUrl { get; set; }
    public string? StoryThumbUrl { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<AdminAboutPageTranslationDto> Translations { get; set; } = new();
    public List<AdminAboutValueDto> Values { get; set; } = new();
    public List<AdminAboutImageDto> Gallery { get; set; } = new();
}

public class AdminAboutPageTranslationDto
{
    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public string? Story { get; set; }
    public string? Vision { get; set; }
    public string? Mission { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

public class AdminAboutValueDto
{
    public Guid Id { get; set; }
    public string IconKey { get; set; } = "award";
    public int DisplayOrder { get; set; }
    public List<AdminAboutValueTranslationDto> Translations { get; set; } = new();
}

public class AdminAboutValueTranslationDto
{
    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class AdminAboutImageDto
{
    public Guid Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string ThumbUrl { get; set; } = string.Empty;
    public int Width { get; set; }
    public int Height { get; set; }
    public int DisplayOrder { get; set; }
    public List<AdminAboutImageTranslationDto> Translations { get; set; } = new();
}

public class AdminAboutImageTranslationDto
{
    public string Locale { get; set; } = null!;
    public string? Caption { get; set; }
    public string? AltText { get; set; }
}

public class UpdateAboutPageRequest
{
    public string? RowVersion { get; set; }
    public bool? IsPublished { get; set; }
    public string? HeroImageUrl { get; set; }
    public string? HeroThumbUrl { get; set; }
    public string? StoryImageUrl { get; set; }
    public string? StoryThumbUrl { get; set; }
    public List<AdminAboutPageTranslationDto> Translations { get; set; } = new();
    public List<UpdateAboutValueItemRequest> Values { get; set; } = new();
    public List<UpdateAboutImageItemRequest> Gallery { get; set; } = new();
}

public class UpdateAboutValueItemRequest
{
    public Guid? Id { get; set; }
    public string IconKey { get; set; } = "award";
    public int DisplayOrder { get; set; }
    public List<AdminAboutValueTranslationDto> Translations { get; set; } = new();
}

public class UpdateAboutImageItemRequest
{
    public Guid? Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string ThumbUrl { get; set; } = string.Empty;
    public int Width { get; set; }
    public int Height { get; set; }
    public int DisplayOrder { get; set; }
    public List<AdminAboutImageTranslationDto> Translations { get; set; } = new();
}

public class AboutImageUploadResponse
{
    public string Url { get; set; } = null!;
    public string ThumbUrl { get; set; } = null!;
    public int Width { get; set; }
    public int Height { get; set; }
    public string OriginalName { get; set; } = null!;
    public long Size { get; set; }
}
