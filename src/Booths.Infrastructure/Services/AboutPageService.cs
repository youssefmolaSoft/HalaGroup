using System.Text.RegularExpressions;
using Booths.Application.AboutPage.Dtos;
using Booths.Application.AboutPage.Interfaces;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public partial class AboutPageService : IAboutPageService
{
    private readonly BoothsDbContext _context;
    private readonly IHtmlSanitizerService _htmlSanitizer;
    private readonly IImageProcessingService _imageProcessingService;
    private readonly ISecurityAuditService _auditService;

    public AboutPageService(
        BoothsDbContext context,
        IHtmlSanitizerService htmlSanitizer,
        IImageProcessingService imageProcessingService,
        ISecurityAuditService auditService)
    {
        _context = context;
        _htmlSanitizer = htmlSanitizer;
        _imageProcessingService = imageProcessingService;
        _auditService = auditService;
    }

    public async Task<PublicAboutPageDto?> GetPublicAsync(string locale, CancellationToken cancellationToken = default)
    {
        var page = await LoadSingletonReadOnlyAsync(cancellationToken);
        if (page == null || !page.IsPublished)
        {
            return null;
        }

        return MapToPublicDto(page, locale);
    }

    public async Task<PublicAboutPageDto> GetPreviewAsync(string locale, CancellationToken cancellationToken = default)
    {
        var page = await LoadSingletonReadOnlyAsync(cancellationToken)
            ?? throw new NotFoundException("AboutPage", "singleton");

        return MapToPublicDto(page, locale);
    }

    public async Task<AdminAboutPageDto> GetAdminAsync(CancellationToken cancellationToken = default)
    {
        var page = await LoadSingletonReadOnlyAsync(cancellationToken);
        if (page == null)
        {
            return new AdminAboutPageDto
            {
                Id = Guid.Empty,
                IsPublished = false,
                RowVersion = "about-v1",
                Translations = AboutPageConstants.SupportedLocales
                    .Select(l => new AdminAboutPageTranslationDto { Locale = l })
                    .ToList()
            };
        }

        return MapToAdminDto(page);
    }

    public async Task<AdminAboutPageDto> UpdateAsync(
        UpdateAboutPageRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var page = await _context.AboutPages
            .Include(a => a.Translations)
            .Include(a => a.Values)
                .ThenInclude(v => v.Translations)
            .Include(a => a.Images)
                .ThenInclude(i => i.Translations)
            .AsSplitQuery()
            .FirstOrDefaultAsync(cancellationToken);

        if (page == null)
        {
            throw new NotFoundException("AboutPage", "singleton");
        }

        // 1. Optimistic Concurrency check (ETag / If-Match or body RowVersion)
        var cleanIfMatch = string.IsNullOrWhiteSpace(ifMatchHeader)
            ? null
            : ifMatchHeader.Trim().Trim('"');
        var expectedVersion = cleanIfMatch ?? request.RowVersion?.Trim();

        if (!string.IsNullOrWhiteSpace(expectedVersion) &&
            !string.Equals(expectedVersion, page.RowVersion, StringComparison.Ordinal))
        {
            throw new ConcurrencyConflictException(
                "قام شخص آخر بتعديل هذه الصفحة. يرجى إعادة تحميل الصفحة.",
                isPreconditionFailed: cleanIfMatch != null);
        }

        // Enforce EF Core concurrency token check during SaveChanges
        _context.Entry(page).Property(a => a.RowVersion).OriginalValue = page.RowVersion;

        // 2. Enforce structural limits
        var incomingValues = request.Values ?? new List<UpdateAboutValueItemRequest>();
        var incomingGallery = request.Gallery ?? new List<UpdateAboutImageItemRequest>();

        if (incomingValues.Count > AboutPageConstants.MaxValues)
        {
            throw new BusinessRuleException(
                $"الحد الأقصى لعدد القيم هو {AboutPageConstants.MaxValues} قيم.",
                new Dictionary<string, string[]> { { "values", new[] { $"Max {AboutPageConstants.MaxValues} values allowed." } } },
                "MaxValuesExceeded");
        }

        if (incomingGallery.Count > AboutPageConstants.MaxGalleryImages)
        {
            throw new BusinessRuleException(
                $"الحد الأقصى لعدد صور المعرض هو {AboutPageConstants.MaxGalleryImages} صورة.",
                new Dictionary<string, string[]> { { "gallery", new[] { $"Max {AboutPageConstants.MaxGalleryImages} images allowed." } } },
                "MaxGalleryImagesExceeded");
        }

        // 3. Collect removed file URLs so we clean up orphans after SaveChanges succeeds
        var filesToDelete = new List<(string? ImageUrl, string? ThumbUrl)>();
        var nextHeroUrl = NormalizeOptional(request.HeroImageUrl);
        var nextHeroThumb = NormalizeOptional(request.HeroThumbUrl);
        var nextStoryUrl = NormalizeOptional(request.StoryImageUrl);
        var nextStoryThumb = NormalizeOptional(request.StoryThumbUrl);

        if (!string.IsNullOrWhiteSpace(page.HeroImageUrl) &&
            !string.Equals(page.HeroImageUrl, nextHeroUrl, StringComparison.OrdinalIgnoreCase))
        {
            filesToDelete.Add((page.HeroImageUrl, page.HeroThumbUrl));
        }

        if (!string.IsNullOrWhiteSpace(page.StoryImageUrl) &&
            !string.Equals(page.StoryImageUrl, nextStoryUrl, StringComparison.OrdinalIgnoreCase))
        {
            filesToDelete.Add((page.StoryImageUrl, page.StoryThumbUrl));
        }

        var nextGalleryUrls = incomingGallery
            .Select(g => g.ImageUrl.Trim())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var existingImg in page.Images)
        {
            if (!nextGalleryUrls.Contains(existingImg.ImageUrl))
            {
                filesToDelete.Add((existingImg.ImageUrl, existingImg.ThumbUrl));
            }
        }

        // 4. Track changed field summary for Audit log
        var changedFields = new List<string>();
        if (!string.Equals(page.HeroImageUrl, nextHeroUrl, StringComparison.Ordinal)) changedFields.Add("HeroImageUrl");
        if (!string.Equals(page.StoryImageUrl, nextStoryUrl, StringComparison.Ordinal)) changedFields.Add("StoryImageUrl");

        page.HeroImageUrl = nextHeroUrl;
        page.HeroThumbUrl = nextHeroThumb;
        page.StoryImageUrl = nextStoryUrl;
        page.StoryThumbUrl = nextStoryThumb;

        // 5. Update translations (sanitizing Story HTML)
        var nextTranslationsMap = new Dictionary<string, AdminAboutPageTranslationDto>(StringComparer.OrdinalIgnoreCase);
        foreach (var item in request.Translations ?? new List<AdminAboutPageTranslationDto>())
        {
            var loc = NormalizeLocale(item.Locale);
            var sanitizedStory = _htmlSanitizer.Sanitize(item.Story);

            var existing = page.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            var title = item.Title?.Trim() ?? string.Empty;
            var subtitle = NormalizeOptional(item.Subtitle);
            var vision = NormalizeOptional(item.Vision);
            var mission = NormalizeOptional(item.Mission);
            var seoTitle = NormalizeOptional(item.SeoTitle);
            var seoDescription = NormalizeOptional(item.SeoDescription);

            if (existing != null)
            {
                if (existing.Title != title || existing.Subtitle != subtitle || existing.Story != sanitizedStory ||
                    existing.Vision != vision || existing.Mission != mission ||
                    existing.SeoTitle != seoTitle || existing.SeoDescription != seoDescription)
                {
                    changedFields.Add($"Translations.{loc}");
                }

                existing.Title = title;
                existing.Subtitle = subtitle;
                existing.Story = sanitizedStory;
                existing.Vision = vision;
                existing.Mission = mission;
                existing.SeoTitle = seoTitle;
                existing.SeoDescription = seoDescription;
            }
            else
            {
                changedFields.Add($"Translations.{loc}");
                page.Translations.Add(new AboutPageTranslation
                {
                    AboutPageId = page.Id,
                    Locale = loc,
                    Title = title,
                    Subtitle = subtitle,
                    Story = sanitizedStory,
                    Vision = vision,
                    Mission = mission,
                    SeoTitle = seoTitle,
                    SeoDescription = seoDescription
                });
            }

            nextTranslationsMap[loc] = new AdminAboutPageTranslationDto
            {
                Locale = loc,
                Title = title,
                Story = sanitizedStory
            };
        }

        // 6. Validate publish rule if already published or requested to publish
        var targetPublishState = request.IsPublished ?? page.IsPublished;
        if (targetPublishState)
        {
            ValidatePublishReadiness(page.Translations);
            page.IsPublished = true;
        }
        else if (request.IsPublished.HasValue)
        {
            page.IsPublished = false;
        }

        // 7. Replace Values (ordered)
        if (page.Values.Any())
        {
            _context.AboutValues.RemoveRange(page.Values);
            changedFields.Add("Values");
        }
        else if (incomingValues.Count > 0)
        {
            changedFields.Add("Values");
        }

        for (int idx = 0; idx < incomingValues.Count; idx++)
        {
            var valReq = incomingValues[idx];
            var iconKey = AboutPageConstants.AllowedIconKeys.Contains(valReq.IconKey?.Trim().ToLowerInvariant() ?? "")
                ? valReq.IconKey!.Trim().ToLowerInvariant()
                : "award";

            var valEntity = new AboutValue
            {
                AboutPageId = page.Id,
                IconKey = iconKey,
                DisplayOrder = idx
            };

            foreach (var vt in valReq.Translations ?? new List<AdminAboutValueTranslationDto>())
            {
                var loc = NormalizeLocale(vt.Locale);
                valEntity.Translations.Add(new AboutValueTranslation
                {
                    AboutValueId = valEntity.Id,
                    Locale = loc,
                    Title = vt.Title?.Trim() ?? string.Empty,
                    Description = NormalizeOptional(vt.Description)
                });
            }

            _context.AboutValues.Add(valEntity);
        }

        // 8. Replace Gallery Images (ordered)
        if (page.Images.Any())
        {
            _context.AboutPageImages.RemoveRange(page.Images);
            changedFields.Add("Gallery");
        }
        else if (incomingGallery.Count > 0)
        {
            changedFields.Add("Gallery");
        }

        for (int idx = 0; idx < incomingGallery.Count; idx++)
        {
            var imgReq = incomingGallery[idx];
            var imgEntity = new AboutPageImage
            {
                AboutPageId = page.Id,
                ImageUrl = imgReq.ImageUrl.Trim(),
                ThumbUrl = string.IsNullOrWhiteSpace(imgReq.ThumbUrl) ? imgReq.ImageUrl.Trim() : imgReq.ThumbUrl.Trim(),
                Width = imgReq.Width,
                Height = imgReq.Height,
                DisplayOrder = idx
            };

            foreach (var it in imgReq.Translations ?? new List<AdminAboutImageTranslationDto>())
            {
                var loc = NormalizeLocale(it.Locale);
                imgEntity.Translations.Add(new AboutPageImageTranslation
                {
                    AboutPageImageId = imgEntity.Id,
                    Locale = loc,
                    Caption = NormalizeOptional(it.Caption),
                    AltText = NormalizeOptional(it.AltText)
                });
            }

            _context.AboutPageImages.Add(imgEntity);
        }

        // 9. Bump concurrency token & audit metadata
        page.RowVersion = Guid.NewGuid().ToString("N");
        page.LastModifiedBy = adminEmail;
        page.LastModifiedAtUtc = DateTime.UtcNow;

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        // 10. Clean up physical orphan image files after DB commit
        foreach (var (imageUrl, thumbUrl) in filesToDelete)
        {
            await _imageProcessingService.DeleteProcessedImageAsync(imageUrl, thumbUrl, cancellationToken);
        }

        // 11. Audit log
        var details = changedFields.Count > 0
            ? $"Updated AboutPage fields: {string.Join(", ", changedFields.Distinct())}"
            : "Saved AboutPage";
        await _auditService.LogAsync(
            SecurityEventType.AboutPageUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            details,
            cancellationToken);

        // Reload clean read-only state with ordered collections
        var reloaded = await LoadSingletonReadOnlyAsync(cancellationToken);
        return MapToAdminDto(reloaded!);
    }

    public async Task<AdminAboutPageDto> PublishAsync(
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var page = await _context.AboutPages
            .Include(a => a.Translations)
            .Include(a => a.Values.OrderBy(v => v.DisplayOrder))
                .ThenInclude(v => v.Translations)
            .Include(a => a.Images.OrderBy(i => i.DisplayOrder))
                .ThenInclude(i => i.Translations)
            .AsSplitQuery()
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("AboutPage", "singleton");

        ValidatePublishReadiness(page.Translations);

        page.IsPublished = true;
        page.RowVersion = Guid.NewGuid().ToString("N");
        page.LastModifiedBy = adminEmail;
        page.LastModifiedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.AboutPagePublished,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            "Published AboutPage",
            cancellationToken);

        return MapToAdminDto(page);
    }

    public async Task<AdminAboutPageDto> UnpublishAsync(
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var page = await _context.AboutPages
            .Include(a => a.Translations)
            .Include(a => a.Values.OrderBy(v => v.DisplayOrder))
                .ThenInclude(v => v.Translations)
            .Include(a => a.Images.OrderBy(i => i.DisplayOrder))
                .ThenInclude(i => i.Translations)
            .AsSplitQuery()
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("AboutPage", "singleton");

        page.IsPublished = false;
        page.RowVersion = Guid.NewGuid().ToString("N");
        page.LastModifiedBy = adminEmail;
        page.LastModifiedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.AboutPageUnpublished,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            "Unpublished AboutPage",
            cancellationToken);

        return MapToAdminDto(page);
    }

    private async Task<AboutPage?> LoadSingletonReadOnlyAsync(CancellationToken cancellationToken)
    {
        return await _context.AboutPages
            .AsNoTracking()
            .AsSplitQuery()
            .Include(a => a.Translations)
            .Include(a => a.Values.OrderBy(v => v.DisplayOrder))
                .ThenInclude(v => v.Translations)
            .Include(a => a.Images.OrderBy(i => i.DisplayOrder))
                .ThenInclude(i => i.Translations)
            .FirstOrDefaultAsync(cancellationToken);
    }

    private static void ValidatePublishReadiness(IEnumerable<AboutPageTranslation> translations)
    {
        var errors = new Dictionary<string, string[]>();
        var list = translations.ToList();

        var ar = list.FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase));
        var en = list.FirstOrDefault(t => t.Locale.Equals("en", StringComparison.OrdinalIgnoreCase));

        if (ar == null || string.IsNullOrWhiteSpace(ar.Title))
        {
            errors["translations.ar.title"] = new[] { "العنوان باللغة العربية مطلوب للنشر." };
        }
        if (ar == null || !HasVisibleHtmlText(ar.Story))
        {
            errors["translations.ar.story"] = new[] { "محتوى القصة باللغة العربية مطلوب للنشر." };
        }
        if (en == null || string.IsNullOrWhiteSpace(en.Title))
        {
            errors["translations.en.title"] = new[] { "English title is required for publishing." };
        }
        if (en == null || !HasVisibleHtmlText(en.Story))
        {
            errors["translations.en.story"] = new[] { "English story content is required for publishing." };
        }

        if (errors.Count > 0)
        {
            throw new BusinessRuleException(
                "يجب إدخال العنوان ومحتوى القصة باللغتين العربية والإنجليزية قبل نشر الصفحة.",
                errors,
                "AboutPagePublishRequirements");
        }
    }

    private static bool HasVisibleHtmlText(string? html)
    {
        if (string.IsNullOrWhiteSpace(html)) return false;
        var stripped = HtmlTagStripRegex().Replace(html, string.Empty).Replace("&nbsp;", " ").Trim();
        return !string.IsNullOrWhiteSpace(stripped);
    }

    [GeneratedRegex("<.*?>")]
    private static partial Regex HtmlTagStripRegex();

    private static PublicAboutPageDto MapToPublicDto(AboutPage page, string requestedLocale)
    {
        var (trans, resolvedLocale) = ResolveTranslation(
            page.Translations,
            requestedLocale,
            t => t.Locale,
            t => !string.IsNullOrWhiteSpace(t.Title));

        var pageTitle = trans?.Title ?? string.Empty;

        var values = page.Values
            .OrderBy(v => v.DisplayOrder)
            .Select(v =>
            {
                var (vt, _) = ResolveTranslation(
                    v.Translations,
                    requestedLocale,
                    x => x.Locale,
                    x => !string.IsNullOrWhiteSpace(x.Title));

                return new PublicAboutValueDto
                {
                    Id = v.Id,
                    IconKey = v.IconKey,
                    Title = vt?.Title ?? string.Empty,
                    Description = vt?.Description
                };
            })
            .Where(v => !string.IsNullOrWhiteSpace(v.Title))
            .ToList();

        var gallery = page.Images
            .OrderBy(i => i.DisplayOrder)
            .Select(i =>
            {
                var (it, _) = ResolveTranslation(
                    i.Translations,
                    requestedLocale,
                    x => x.Locale,
                    x => !string.IsNullOrWhiteSpace(x.AltText) || !string.IsNullOrWhiteSpace(x.Caption));

                var caption = NormalizeOptional(it?.Caption);
                var altText = NormalizeOptional(it?.AltText) ?? caption ?? pageTitle;

                return new PublicAboutGalleryImageDto
                {
                    Id = i.Id,
                    ImageUrl = i.ImageUrl,
                    ThumbUrl = i.ThumbUrl,
                    Width = i.Width,
                    Height = i.Height,
                    AltText = altText,
                    Caption = caption
                };
            })
            .ToList();

        return new PublicAboutPageDto
        {
            ResolvedLocale = resolvedLocale,
            Title = pageTitle,
            Subtitle = trans?.Subtitle,
            Story = trans?.Story,
            Vision = trans?.Vision,
            Mission = trans?.Mission,
            HeroImageUrl = page.HeroImageUrl,
            StoryImageUrl = page.StoryImageUrl,
            Values = values,
            Gallery = gallery,
            SeoTitle = trans?.SeoTitle,
            SeoDescription = trans?.SeoDescription
        };
    }

    private static AdminAboutPageDto MapToAdminDto(AboutPage page)
    {
        return new AdminAboutPageDto
        {
            Id = page.Id,
            IsPublished = page.IsPublished,
            HeroImageUrl = page.HeroImageUrl,
            HeroThumbUrl = page.HeroThumbUrl,
            StoryImageUrl = page.StoryImageUrl,
            StoryThumbUrl = page.StoryThumbUrl,
            RowVersion = page.RowVersion,
            LastModifiedAtUtc = page.LastModifiedAtUtc,
            LastModifiedBy = page.LastModifiedBy,
            Translations = AboutPageConstants.SupportedLocales.Select(loc =>
            {
                var existing = page.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                return new AdminAboutPageTranslationDto
                {
                    Locale = loc,
                    Title = existing?.Title ?? string.Empty,
                    Subtitle = existing?.Subtitle,
                    Story = existing?.Story,
                    Vision = existing?.Vision,
                    Mission = existing?.Mission,
                    SeoTitle = existing?.SeoTitle,
                    SeoDescription = existing?.SeoDescription
                };
            }).ToList(),
            Values = page.Values
                .OrderBy(v => v.DisplayOrder)
                .Select(v => new AdminAboutValueDto
                {
                    Id = v.Id,
                    IconKey = v.IconKey,
                    DisplayOrder = v.DisplayOrder,
                    Translations = AboutPageConstants.SupportedLocales.Select(loc =>
                    {
                        var existing = v.Translations.FirstOrDefault(vt => vt.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                        return new AdminAboutValueTranslationDto
                        {
                            Locale = loc,
                            Title = existing?.Title ?? string.Empty,
                            Description = existing?.Description
                        };
                    }).ToList()
                }).ToList(),
            Gallery = page.Images
                .OrderBy(i => i.DisplayOrder)
                .Select(i => new AdminAboutImageDto
                {
                    Id = i.Id,
                    ImageUrl = i.ImageUrl,
                    ThumbUrl = i.ThumbUrl,
                    Width = i.Width,
                    Height = i.Height,
                    DisplayOrder = i.DisplayOrder,
                    Translations = AboutPageConstants.SupportedLocales.Select(loc =>
                    {
                        var existing = i.Translations.FirstOrDefault(it => it.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                        return new AdminAboutImageTranslationDto
                        {
                            Locale = loc,
                            Caption = existing?.Caption,
                            AltText = existing?.AltText
                        };
                    }).ToList()
                }).ToList()
        };
    }

    private static (T? Translation, string ResolvedLocale) ResolveTranslation<T>(
        IEnumerable<T> translations,
        string? requestedLocale,
        Func<T, string> localeSelector,
        Func<T, bool> hasContent) where T : class
    {
        var list = translations.ToList();
        if (list.Count == 0)
        {
            return (null, "ar");
        }

        var normalized = NormalizeLocale(requestedLocale);

        var exact = list.FirstOrDefault(t => localeSelector(t).Equals(normalized, StringComparison.OrdinalIgnoreCase));
        if (exact != null && hasContent(exact))
        {
            return (exact, localeSelector(exact));
        }

        // Prompt rule: missing locale -> English fallback
        var enMatch = list.FirstOrDefault(t => localeSelector(t).Equals("en", StringComparison.OrdinalIgnoreCase));
        if (enMatch != null && hasContent(enMatch))
        {
            return (enMatch, localeSelector(enMatch));
        }

        var arMatch = list.FirstOrDefault(t => localeSelector(t).Equals("ar", StringComparison.OrdinalIgnoreCase));
        if (arMatch != null && hasContent(arMatch))
        {
            return (arMatch, localeSelector(arMatch));
        }

        var fallback = exact ?? enMatch ?? arMatch ?? list.First();
        return (fallback, localeSelector(fallback));
    }

    private static string NormalizeLocale(string? locale)
    {
        if (string.IsNullOrWhiteSpace(locale)) return "ar";
        var n = locale.Trim().ToLowerInvariant();
        return AboutPageConstants.SupportedLocales.Contains(n) ? n : "ar";
    }

    private static string? NormalizeOptional(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }
}
