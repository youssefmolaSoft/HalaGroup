namespace Booths.Application.HomeSections.Dtos;

public static class HomeSectionsConstants
{
    public const int MaxHomeServices = 4;
    public const int MaxActiveGalleryImages = 24;
    public const int MaxQuoteLength = 400;
    public const int MaxCtaBenefits = 4;

    public static readonly IReadOnlyList<string> SupportedLocales = new[] { "ar", "en", "tr" };

    public static readonly IReadOnlySet<string> AllowedServiceIconKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "briefcase",
        "calendar",
        "globe",
        "users",
        "building",
        "sparkles",
        "shield-check",
        "trending-up",
        "share"
    };

    public static readonly IReadOnlySet<string> AllowedBenefitIconKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "trending-up",
        "share",
        "shield-check",
        "users",
        "globe",
        "briefcase",
        "sparkles",
        "check-circle"
    };
}

// =====================================
// Public Home Sections DTO (GET /api/v1/home/sections)
// =====================================

public class PublicHomeSectionsDto
{
    public string ResolvedLocale { get; set; } = "ar";
    public PublicHomeServicesSectionDto? Services { get; set; }
    public PublicHomeTestimonialsSectionDto? Testimonials { get; set; }
    public PublicHomeGallerySectionDto? Gallery { get; set; }
    public PublicHomeStatsSectionDto? Stats { get; set; }
    public PublicHomeContactCtaDto? ContactCta { get; set; }
}

public class PublicHomeStatsSectionDto
{
    public bool IsVisible { get; set; }
    public List<PublicStatItemDto> Items { get; set; } = new();
}

public class PublicStatItemDto
{
    public Guid Id { get; set; }
    public int Value { get; set; }
    public string? Suffix { get; set; }
    public string Label { get; set; } = string.Empty;
}

public class PublicHomeServicesSectionDto
{
    public bool IsVisible { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public List<PublicHomeServiceItemDto> Items { get; set; } = new();
}

public class PublicHomeServiceItemDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string IconKey { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string Href { get; set; } = string.Empty;
}

public class PublicServicePageDetailDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string IconKey { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string ResolvedLocale { get; set; } = "ar";
}

public class PublicHomeTestimonialsSectionDto
{
    public bool IsVisible { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public List<PublicTestimonialItemDto> Items { get; set; } = new();
}

public class PublicTestimonialItemDto
{
    public Guid Id { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public string? AuthorRole { get; set; }
    public string Quote { get; set; } = string.Empty;
    public int? Rating { get; set; }
    public string? AvatarUrl { get; set; }
}

public class PublicHomeGallerySectionDto
{
    public bool IsVisible { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public List<PublicGalleryImageItemDto> Items { get; set; } = new();
}

public class PublicGalleryImageItemDto
{
    public Guid Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string? ThumbUrl { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public string AltText { get; set; } = string.Empty;
    public string? Caption { get; set; }
}

public class PublicHomeContactCtaDto
{
    public bool IsVisible { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Intro { get; set; }
    public List<PublicCtaBenefitDto> Benefits { get; set; } = new();
    public PublicTestimonialItemDto? FeaturedTestimonial { get; set; }
    public PublicCtaContactInfoDto Contact { get; set; } = new();
}

public class PublicCtaBenefitDto
{
    public Guid Id { get; set; }
    public string IconKey { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class PublicCtaContactInfoDto
{
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? WhatsAppNumber { get; set; }
    public string? WhatsAppNote { get; set; }
}

// =====================================
// Shared Admin Section Header DTOs
// =====================================

public class AdminSectionTranslationDto
{
    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
}

public class AdminSectionMetaDto
{
    public Guid Id { get; set; }
    public bool IsVisible { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<AdminSectionTranslationDto> Translations { get; set; } = new();
}

// =====================================
// Admin Services Tab DTOs
// =====================================

public class AdminHomeServicesSectionDto
{
    public AdminSectionMetaDto Section { get; set; } = new();
    public List<AdminServicePageItemDto> Services { get; set; } = new();
}

public class AdminServicePageItemDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string IconKey { get; set; } = string.Empty;
    public bool ShowOnHome { get; set; }
    public int HomeSortOrder { get; set; }
    public bool IsPublished { get; set; }
    public string TitleAr { get; set; } = string.Empty;
    public string TitleEn { get; set; } = string.Empty;
}

public class UpdateHomeServicesSectionRequest
{
    public bool IsVisible { get; set; }
    public string? RowVersion { get; set; }
    public List<AdminSectionTranslationDto> Translations { get; set; } = new();
    public List<UpdateHomeServicePlacementDto> Services { get; set; } = new();
}

public class UpdateHomeServicePlacementDto
{
    public Guid Id { get; set; }
    public bool ShowOnHome { get; set; }
    public int HomeSortOrder { get; set; }
}

// =====================================
// Admin Testimonials Tab DTOs
// =====================================

public class AdminTestimonialsSectionDto
{
    public AdminSectionMetaDto Section { get; set; } = new();
    public List<AdminTestimonialDto> Items { get; set; } = new();
}

public class AdminTestimonialDto
{
    public Guid Id { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public int? Rating { get; set; }
    public string? AvatarUrl { get; set; }
    public bool IsActive { get; set; }
    public bool IsFeatured { get; set; }
    public int SortOrder { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<AdminTestimonialTranslationDto> Translations { get; set; } = new();
}

public class AdminTestimonialTranslationDto
{
    public string Locale { get; set; } = null!;
    public string? AuthorRole { get; set; }
    public string Quote { get; set; } = string.Empty;
}

public class UpdateSectionSettingsRequest
{
    public bool IsVisible { get; set; }
    public string? RowVersion { get; set; }
    public List<AdminSectionTranslationDto> Translations { get; set; } = new();
}

public class UpsertTestimonialRequest
{
    public string AuthorName { get; set; } = string.Empty;
    public int? Rating { get; set; }
    public string? AvatarUrl { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsFeatured { get; set; }
    public int SortOrder { get; set; }
    public string? RowVersion { get; set; }
    public List<AdminTestimonialTranslationDto> Translations { get; set; } = new();
}

public class ReorderItemsRequest
{
    public List<Guid> OrderedIds { get; set; } = new();
}

// =====================================
// Admin Gallery Tab DTOs
// =====================================

public class AdminGallerySectionDto
{
    public AdminSectionMetaDto Section { get; set; } = new();
    public List<AdminGalleryImageDto> Images { get; set; } = new();
}

public class AdminGalleryImageDto
{
    public Guid Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string? ThumbUrl { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public List<AdminGalleryImageTranslationDto> Translations { get; set; } = new();
}

public class AdminGalleryImageTranslationDto
{
    public string Locale { get; set; } = null!;
    public string AltText { get; set; } = string.Empty;
    public string? Caption { get; set; }
}

public class UpdateGallerySectionRequest
{
    public bool IsVisible { get; set; }
    public string? RowVersion { get; set; }
    public List<AdminSectionTranslationDto> Translations { get; set; } = new();
    public List<UpdateGalleryImageItemDto> Images { get; set; } = new();
}

public class UpdateGalleryImageItemDto
{
    public Guid Id { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; }
    public List<AdminGalleryImageTranslationDto> Translations { get; set; } = new();
}

// =====================================
// Admin Contact CTA Tab DTOs
// =====================================

public class AdminHomeContactCtaDto
{
    public Guid Id { get; set; }
    public bool IsVisible { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<AdminContactCtaTranslationDto> Translations { get; set; } = new();
    public List<AdminContactCtaBenefitDto> Benefits { get; set; } = new();
    public PublicTestimonialItemDto? FeaturedTestimonial { get; set; }
}

public class AdminContactCtaTranslationDto
{
    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Intro { get; set; }
}

public class AdminContactCtaBenefitDto
{
    public Guid? Id { get; set; }
    public string IconKey { get; set; } = "trending-up";
    public int SortOrder { get; set; }
    public List<AdminContactCtaBenefitTranslationDto> Translations { get; set; } = new();
}

public class AdminContactCtaBenefitTranslationDto
{
    public string Locale { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class UpdateHomeContactCtaRequest
{
    public bool IsVisible { get; set; }
    public string? RowVersion { get; set; }
    public List<AdminContactCtaTranslationDto> Translations { get; set; } = new();
    public List<AdminContactCtaBenefitDto> Benefits { get; set; } = new();
}

// =====================================
// Admin Stats Tab DTOs
// =====================================

public class AdminHomeStatsSectionDto
{
    public Guid Id { get; set; }
    public bool IsVisible { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<AdminStatItemDto> Items { get; set; } = new();
}

public class AdminStatItemDto
{
    public Guid? Id { get; set; }
    public int Value { get; set; }
    public string? Suffix { get; set; }
    public int SortOrder { get; set; }
    public bool IsVisible { get; set; } = true;
    public List<AdminStatItemTranslationDto> Translations { get; set; } = new();
}

public class AdminStatItemTranslationDto
{
    public string Locale { get; set; } = null!;
    public string Label { get; set; } = string.Empty;
}

public class UpdateHomeStatsSectionRequest
{
    public bool IsVisible { get; set; }
    public string? RowVersion { get; set; }
    public List<AdminStatItemDto> Items { get; set; } = new();
}
