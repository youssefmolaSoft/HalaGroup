using Booths.Domain.Enums;

namespace Booths.Application.LegalPages.Dtos;

public class PublicLegalNavItemDto
{
    public Guid Id { get; set; }
    public LegalPageKind Kind { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public bool ShowInFooter { get; set; }
    public int FooterOrder { get; set; }
    public DateOnly? EffectiveDate { get; set; }
    public string ResolvedLocale { get; set; } = "ar";
}

public class PublicLegalPageDetailDto
{
    public Guid Id { get; set; }
    public LegalPageKind Kind { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string ContentHtml { get; set; } = string.Empty;
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public DateOnly? EffectiveDate { get; set; }
    public DateTime? PublishedAtUtc { get; set; }
    public string ResolvedLocale { get; set; } = "ar";
    public string ContentLocale { get; set; } = "ar";
    public bool IsFallback { get; set; }
    public IReadOnlyList<string> AvailableLocales { get; set; } = Array.Empty<string>();
}

public class AdminLegalLocaleCompletenessDto
{
    public string Locale { get; set; } = "ar";
    public bool HasTitle { get; set; }
    public bool HasContent { get; set; }
    public bool ContainsTodo { get; set; }
    public int PlainTextLength { get; set; }
    public bool IsReadyForPublish { get; set; }
}

public class AdminLegalPageListItemDto
{
    public Guid Id { get; set; }
    public LegalPageKind Kind { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public bool IsPublished { get; set; }
    public bool HasBeenPublished { get; set; }
    public DateTime? PublishedAtUtc { get; set; }
    public DateOnly? EffectiveDate { get; set; }
    public bool ShowInFooter { get; set; }
    public int FooterOrder { get; set; }
    public string? LastModifiedBy { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public IReadOnlyList<AdminLegalLocaleCompletenessDto> Completeness { get; set; } = Array.Empty<AdminLegalLocaleCompletenessDto>();
}

public class AdminLegalPageListResponseDto
{
    public IReadOnlyList<AdminLegalPageListItemDto> Items { get; set; } = Array.Empty<AdminLegalPageListItemDto>();
    public bool IsWhatsAppRegistrationEnabled { get; set; }
    public bool HasPublishedPrivacyOrKvkk { get; set; }
}

public class AdminLegalPageTranslationDto
{
    public string Locale { get; set; } = "ar";
    public string Title { get; set; } = string.Empty;
    public string? ContentHtml { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

public class AdminLegalPageDetailDto
{
    public Guid Id { get; set; }
    public LegalPageKind Kind { get; set; }
    public bool IsSystemKind { get; set; }
    public string Slug { get; set; } = string.Empty;
    public bool IsSlugLocked { get; set; }
    public bool IsPublished { get; set; }
    public bool HasBeenPublished { get; set; }
    public DateTime? PublishedAtUtc { get; set; }
    public DateOnly? EffectiveDate { get; set; }
    public bool ShowInFooter { get; set; }
    public int FooterOrder { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public string? CreatedBy { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public IReadOnlyList<AdminLegalPageTranslationDto> Translations { get; set; } = Array.Empty<AdminLegalPageTranslationDto>();
    public IReadOnlyList<AdminLegalLocaleCompletenessDto> Completeness { get; set; } = Array.Empty<AdminLegalLocaleCompletenessDto>();
    public IReadOnlyList<string> PublishBlockingReasons { get; set; } = Array.Empty<string>();
}

public class SaveLegalPageRequest
{
    public LegalPageKind Kind { get; set; } = LegalPageKind.Custom;
    public string Slug { get; set; } = string.Empty;
    public bool IsPublished { get; set; }
    public DateOnly? EffectiveDate { get; set; }
    public bool ShowInFooter { get; set; } = true;
    public int FooterOrder { get; set; }
    public string? RowVersion { get; set; }
    public List<AdminLegalPageTranslationDto> Translations { get; set; } = new();
}

public class PublishLegalPageRequest
{
    public DateOnly? EffectiveDate { get; set; }
    public string? RowVersion { get; set; }
}

public class UnpublishLegalPageRequest
{
    public bool Confirm { get; set; }
    public string? RowVersion { get; set; }
}

public class AdminLegalPageRevisionDto
{
    public Guid Id { get; set; }
    public string Locale { get; set; } = "ar";
    public string TitleSnapshot { get; set; } = string.Empty;
    public string ContentHtml { get; set; } = string.Empty;
    public string? ChangedBy { get; set; }
    public DateTime ChangedAtUtc { get; set; }
    public string ContentHash { get; set; } = string.Empty;
    public LegalPageRevisionReason Reason { get; set; }
}
