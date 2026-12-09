using System.Text.Json.Serialization;
using Booths.Domain.Enums;

namespace Booths.Application.SiteSettings.Dtos;

public static class SiteSettingsConstants
{
    public const int MaxSocialLinks = 10;
    public const int MaxHomeSeoTitleLength = 70;
    public const int MaxHomeSeoDescriptionLength = 170;
    public const int MaxHomeOgImageUrlLength = 500;
    public static readonly IReadOnlyList<string> SupportedLocales = new[] { "ar", "en", "tr" };
}

// =====================================
// Public DTOs
// =====================================

public class PublicSiteSettingsDto
{
    public string ResolvedLocale { get; set; } = "ar";
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? WhatsAppNumber { get; set; }
    public string? WhatsAppNote { get; set; }
    public string? Address { get; set; }
    public string? HomeSeoTitle { get; set; }
    public string? HomeSeoDescription { get; set; }
    public string? HomeOgImageUrl { get; set; }
    public int? HomeOgImageWidth { get; set; }
    public int? HomeOgImageHeight { get; set; }
    public DateTime? LastModifiedAtUtc { get; set; }
    public List<PublicSocialLinkDto> SocialLinks { get; set; } = new();
}

public class PublicSocialLinkDto
{
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public SocialPlatform Platform { get; set; }
    public string Url { get; set; } = string.Empty;
}

// =====================================
// Admin DTOs & Requests
// =====================================

public class AdminSiteSettingsDto
{
    public Guid Id { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? WhatsAppNumber { get; set; }
    public string RowVersion { get; set; } = string.Empty;
    public DateTime? LastModifiedAtUtc { get; set; }
    public string? LastModifiedBy { get; set; }
    public List<AdminSiteSettingsTranslationDto> Translations { get; set; } = new();
    public List<AdminSocialLinkDto> SocialLinks { get; set; } = new();
}

public class AdminSiteSettingsTranslationDto
{
    public string Locale { get; set; } = null!;
    public string? Address { get; set; }
    public string? WhatsAppNote { get; set; }
    public string? HomeSeoTitle { get; set; }
    public string? HomeSeoDescription { get; set; }
    public string? HomeOgImageUrl { get; set; }
    public int? HomeOgImageWidth { get; set; }
    public int? HomeOgImageHeight { get; set; }
}

public class AdminSocialLinkDto
{
    public Guid? Id { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public SocialPlatform Platform { get; set; }

    public string Url { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class UpdateSiteSettingsRequest
{
    public string? RowVersion { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? WhatsAppNumber { get; set; }
    public List<AdminSiteSettingsTranslationDto> Translations { get; set; } = new();
    public List<AdminSocialLinkDto> SocialLinks { get; set; } = new();
}
