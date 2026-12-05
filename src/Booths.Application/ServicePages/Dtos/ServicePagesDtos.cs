using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Domain.Entities;

namespace Booths.Application.ServicePages.Dtos;

public static class ServicePagesConstants
{
    public const int MaxBenefits = 6;
    public const int MinCoverWidth = 1200;
    public const int MinCoverHeight = 900;
    public const long MaxCoverFileSizeBytes = 5 * 1024 * 1024; // 5 MB

    public static readonly IReadOnlyList<string> SupportedLocales = new[] { "ar", "en", "tr" };

    public static readonly IReadOnlySet<string> AllowedIconKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "handshake",
        "users",
        "calendar",
        "map-pin",
        "globe",
        "shield",
        "shield-check",
        "star",
        "briefcase",
        "building",
        "sparkles",
        "trending-up",
        "share",
        "check-circle"
    };
}

// =====================================
// Public DTOs
// =====================================

public class PublicServiceListItemDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string IconKey { get; set; } = "briefcase";
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public bool ShowOnHome { get; set; }
    public int HomeSortOrder { get; set; }
    public bool ShowInNavigation { get; set; }
    public int SortOrder { get; set; }
    public string Href => $"/services/{Slug}";
}

public class PublicServiceBenefitDto
{
    public Guid Id { get; set; }
    public string IconKey { get; set; } = "handshake";
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class PublicServiceCtaDto
{
    public string Mode { get; set; } = "WhatsApp";
    public string? Title { get; set; }
    public string? Text { get; set; }
    public string? ButtonLabel { get; set; }
    public string? Href { get; set; }
}

public class PublicServiceDetailDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string IconKey { get; set; } = "briefcase";
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string? Intro { get; set; }
    public string? Description { get; set; }
    public string? CoverImageUrl { get; set; }
    public string? CoverImageThumbUrl { get; set; }
    public int? CoverImageWidth { get; set; }
    public int? CoverImageHeight { get; set; }
    public string? CoverImageAlt { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public string? ExhibitionsSectionTitle { get; set; }
    public string? EmptyTitle { get; set; }
    public string? EmptyText { get; set; }
    public List<PublicServiceBenefitDto> Benefits { get; set; } = new();
    public List<ExhibitionListDto> Exhibitions { get; set; } = new();
    public PublicServiceCtaDto? Cta { get; set; }
    public string ResolvedLocale { get; set; } = "ar";
}

// =====================================
// Admin DTOs
// =====================================

public class AdminServicePageListItemDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string IconKey { get; set; } = "briefcase";
    public bool IsPublished { get; set; }
    public bool ShowOnHome { get; set; }
    public int HomeSortOrder { get; set; }
    public bool ShowInNavigation { get; set; }
    public int SortOrder { get; set; }
    public int BenefitCount { get; set; }
    public int ExhibitionCount { get; set; }
    public bool HasCoverImage { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
    public string RowVersion { get; set; } = string.Empty;
}

public class AdminServicePageTranslationDto
{
    public string Locale { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? Intro { get; set; }
    public string? CoverImageAlt { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public string? ExhibitionsSectionTitle { get; set; }
    public string? EmptyTitle { get; set; }
    public string? EmptyText { get; set; }
    public string? CtaTitle { get; set; }
    public string? CtaText { get; set; }
    public string? CtaButtonLabel { get; set; }
}

public class AdminServiceBenefitTranslationDto
{
    public string Locale { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class AdminServiceBenefitDto
{
    public Guid? Id { get; set; }
    public string IconKey { get; set; } = "handshake";
    public int SortOrder { get; set; }
    public List<AdminServiceBenefitTranslationDto> Translations { get; set; } = new();
}

public class AdminServiceExhibitionDto
{
    public Guid ExhibitionId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public bool IsPublished { get; set; }
    public int TemporalStatus { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? CoverImageUrl { get; set; }
    public int SortOrder { get; set; }
}

public class AdminServicePageDetailDto
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public bool IsSlugLocked { get; set; }
    public string IconKey { get; set; } = "briefcase";
    public int SortOrder { get; set; }
    public bool ShowOnHome { get; set; }
    public int HomeSortOrder { get; set; }
    public bool ShowInNavigation { get; set; }
    public bool IsPublished { get; set; }
    public string? CoverImageUrl { get; set; }
    public string? CoverImageThumbUrl { get; set; }
    public int? CoverImageWidth { get; set; }
    public int? CoverImageHeight { get; set; }
    public ServicePageCtaMode CtaMode { get; set; }
    public string? CtaCustomUrl { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
    public List<AdminServicePageTranslationDto> Translations { get; set; } = new();
    public List<AdminServiceBenefitDto> Benefits { get; set; } = new();
    public List<AdminServiceExhibitionDto> Exhibitions { get; set; } = new();
}

public class SaveServicePageRequest
{
    public string Slug { get; set; } = string.Empty;
    public string IconKey { get; set; } = "briefcase";
    public int SortOrder { get; set; }
    public bool ShowOnHome { get; set; }
    public int HomeSortOrder { get; set; }
    public bool ShowInNavigation { get; set; } = true;
    public bool IsPublished { get; set; }
    public ServicePageCtaMode CtaMode { get; set; } = ServicePageCtaMode.WhatsApp;
    public string? CtaCustomUrl { get; set; }
    public List<AdminServicePageTranslationDto> Translations { get; set; } = new();
    public List<AdminServiceBenefitDto> Benefits { get; set; } = new();
    public List<Guid> ExhibitionIds { get; set; } = new();
}

public class ReorderServicePagesRequest
{
    public List<Guid> OrderedIds { get; set; } = new();
}

public class UploadServiceCoverResponse
{
    public string CoverImageUrl { get; set; } = string.Empty;
    public string CoverImageThumbUrl { get; set; } = string.Empty;
    public int CoverImageWidth { get; set; }
    public int CoverImageHeight { get; set; }
    public string RowVersion { get; set; } = string.Empty;
}
