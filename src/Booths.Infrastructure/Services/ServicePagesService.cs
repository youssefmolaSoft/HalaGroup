using Booths.Application.AboutPage.Interfaces;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Interfaces;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.ServicePages.Dtos;
using Booths.Application.ServicePages.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public class ServicePagesService : IServicePagesService
{
    private readonly BoothsDbContext _context;
    private readonly IImageProcessingService _imageProcessingService;
    private readonly ISecurityAuditService _auditService;

    public ServicePagesService(
        BoothsDbContext context,
        IImageProcessingService imageProcessingService,
        ISecurityAuditService auditService)
    {
        _context = context;
        _imageProcessingService = imageProcessingService;
        _auditService = auditService;
    }

    public async Task<IReadOnlyList<PublicServiceListItemDto>> GetPublicListAsync(
        string locale,
        CancellationToken cancellationToken = default)
    {
        var loc = NormalizeLocale(locale);
        var pages = await _context.ServicePages
            .AsNoTracking()
            .Include(s => s.Translations)
            .Where(s => s.IsPublished)
            .OrderBy(s => s.SortOrder)
            .ThenBy(s => s.Slug)
            .ToListAsync(cancellationToken);

        return pages.Select(s =>
        {
            var (tr, _) = ResolveTranslation(s.Translations, loc);
            return new PublicServiceListItemDto
            {
                Id = s.Id,
                Slug = s.Slug,
                IconKey = s.IconKey,
                Title = tr?.Title ?? s.Slug,
                ShortDescription = tr?.ShortDescription,
                ShowOnHome = s.ShowOnHome,
                HomeSortOrder = s.HomeSortOrder,
                ShowInNavigation = s.ShowInNavigation,
                SortOrder = s.SortOrder
            };
        }).ToList();
    }

    public async Task<PublicServiceDetailDto?> GetPublicBySlugAsync(
        string slug,
        string locale,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(slug)) return null;

        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var loc = NormalizeLocale(locale);

        var page = await _context.ServicePages
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.Translations)
            .Include(s => s.Benefits)
                .ThenInclude(b => b.Translations)
            .Include(s => s.Exhibitions)
                .ThenInclude(se => se.Exhibition)
                    .ThenInclude(e => e.Translations)
            .Include(s => s.Exhibitions)
                .ThenInclude(se => se.Exhibition)
                    .ThenInclude(e => e.Venue)
                        .ThenInclude(v => v.Translations)
            .Include(s => s.Exhibitions)
                .ThenInclude(se => se.Exhibition)
                    .ThenInclude(e => e.ExhibitionSectors)
                        .ThenInclude(es => es.Sector)
                            .ThenInclude(sec => sec.Translations)
            .FirstOrDefaultAsync(s => s.Slug.ToLower() == normalizedSlug && s.IsPublished, cancellationToken);

        if (page == null) return null;

        var (tr, resolvedLoc) = ResolveTranslation(page.Translations, loc);

        var benefits = page.Benefits
            .OrderBy(b => b.SortOrder)
            .ThenBy(b => b.Id)
            .Select(b =>
            {
                var (bTr, _) = ResolveTranslation(b.Translations, loc);
                return new PublicServiceBenefitDto
                {
                    Id = b.Id,
                    IconKey = b.IconKey,
                    Title = bTr?.Title ?? string.Empty,
                    Description = bTr?.Description
                };
            })
            .ToList();

        var exhibitions = page.Exhibitions
            .Where(se => se.Exhibition != null && se.Exhibition.Status == ExhibitionStatus.Published)
            .Select(se => new
            {
                Link = se,
                Exhibition = se.Exhibition,
                Status = se.Exhibition.CalculateTemporalStatus()
            })
            .Where(x => x.Status != TemporalStatus.Past)
            .OrderBy(x => x.Status == TemporalStatus.Ongoing ? 0 : 1)
            .ThenBy(x => x.Exhibition.StartDate)
            .ThenBy(x => x.Link.SortOrder)
            .Select(x => MapExhibitionListDto(x.Exhibition, x.Status, loc))
            .ToList();

        var siteWhatsApp = await _context.SiteSettings
            .AsNoTracking()
            .Select(s => s.WhatsAppNumber)
            .FirstOrDefaultAsync(cancellationToken);

        var cta = BuildPublicCta(page, tr, siteWhatsApp);

        return new PublicServiceDetailDto
        {
            Id = page.Id,
            Slug = page.Slug,
            IconKey = page.IconKey,
            Title = tr?.Title ?? page.Slug,
            ShortDescription = tr?.ShortDescription,
            Intro = tr?.Intro,
            Description = tr?.Description,
            CoverImageUrl = page.CoverImageUrl,
            CoverImageThumbUrl = page.CoverImageThumbUrl,
            CoverImageWidth = page.CoverImageWidth,
            CoverImageHeight = page.CoverImageHeight,
            CoverImageAlt = tr?.CoverImageAlt,
            SeoTitle = tr?.SeoTitle ?? tr?.Title,
            SeoDescription = tr?.SeoDescription ?? tr?.Intro ?? tr?.ShortDescription,
            ExhibitionsSectionTitle = tr?.ExhibitionsSectionTitle,
            EmptyTitle = tr?.EmptyTitle,
            EmptyText = tr?.EmptyText,
            Benefits = benefits,
            Exhibitions = exhibitions,
            Cta = cta,
            ResolvedLocale = resolvedLoc
        };
    }

    public async Task<IReadOnlyList<AdminServicePageListItemDto>> GetAdminListAsync(
        CancellationToken cancellationToken = default)
    {
        var pages = await _context.ServicePages
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.Translations)
            .Include(s => s.Benefits)
            .Include(s => s.Exhibitions)
            .OrderBy(s => s.SortOrder)
            .ThenBy(s => s.Slug)
            .ToListAsync(cancellationToken);

        return pages.Select(s =>
        {
            var (tr, _) = ResolveTranslation(s.Translations, "ar");
            return new AdminServicePageListItemDto
            {
                Id = s.Id,
                Slug = s.Slug,
                Title = tr?.Title ?? s.Slug,
                IconKey = s.IconKey,
                IsPublished = s.IsPublished,
                ShowOnHome = s.ShowOnHome,
                HomeSortOrder = s.HomeSortOrder,
                ShowInNavigation = s.ShowInNavigation,
                SortOrder = s.SortOrder,
                BenefitCount = s.Benefits.Count,
                ExhibitionCount = s.Exhibitions.Count,
                HasCoverImage = !string.IsNullOrWhiteSpace(s.CoverImageUrl),
                LastModifiedAtUtc = s.LastModifiedAtUtc ?? s.CreatedAtUtc,
                RowVersion = s.RowVersion
            };
        }).ToList();
    }

    public async Task<AdminServicePageDetailDto?> GetAdminByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var page = await _context.ServicePages
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.Translations)
            .Include(s => s.Benefits)
                .ThenInclude(b => b.Translations)
            .Include(s => s.Exhibitions)
                .ThenInclude(se => se.Exhibition)
                    .ThenInclude(e => e.Translations)
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);

        return page == null ? null : MapAdminDetailDto(page);
    }

    public async Task<AdminServicePageDetailDto> CreateAsync(
        SaveServicePageRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        var slugExists = await _context.ServicePages
            .AnyAsync(s => s.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (slugExists)
        {
            throw new BusinessRuleException("الرابط (Slug) مستخدم بالفعل في صفحة أخرى.", "DuplicateSlug");
        }

        if (request.IsPublished)
        {
            ValidatePublishRequirements(coverImageUrl: null, request.Translations);
        }

        var entity = new ServicePage
        {
            Id = Guid.NewGuid(),
            Slug = normalizedSlug,
            IconKey = request.IconKey.Trim().ToLowerInvariant(),
            SortOrder = request.SortOrder,
            ShowOnHome = request.ShowOnHome,
            HomeSortOrder = request.HomeSortOrder,
            ShowInNavigation = request.ShowInNavigation,
            IsPublished = request.IsPublished,
            CtaMode = request.CtaMode,
            CtaCustomUrl = request.CtaMode == ServicePageCtaMode.Custom ? NormalizeOptional(request.CtaCustomUrl) : null,
            RowVersion = Guid.NewGuid().ToString("N"),
            CreatedBy = adminEmail,
            CreatedAtUtc = DateTime.UtcNow
        };

        ApplyTranslations(entity, request.Translations);
        await ApplyBenefitsAsync(entity, request.Benefits, isNew: true, cancellationToken);
        await ApplyExhibitionsAsync(entity, request.ExhibitionIds, isNew: true, cancellationToken);

        _context.ServicePages.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ServicePageCreated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Created ServicePage '{entity.Slug}' (Id={entity.Id}, Published={entity.IsPublished})",
            cancellationToken);

        return (await GetAdminByIdAsync(entity.Id, cancellationToken))!;
    }

    public async Task<AdminServicePageDetailDto> UpdateAsync(
        Guid id,
        SaveServicePageRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.ServicePages
            .AsSplitQuery()
            .Include(s => s.Translations)
            .Include(s => s.Benefits)
                .ThenInclude(b => b.Translations)
            .Include(s => s.Exhibitions)
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(ServicePage), id);

        ValidateIfMatch(entity.RowVersion, ifMatchHeader);
        _context.Entry(entity).Property(s => s.RowVersion).OriginalValue = entity.RowVersion;

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        if (!string.Equals(entity.Slug, normalizedSlug, StringComparison.OrdinalIgnoreCase))
        {
            if (entity.IsPublished)
            {
                throw new BusinessRuleException(
                    "لا يمكن تغيير الرابط (Slug) بعد نشر الصفحة حفاظاً على الروابط الخارجية.",
                    "SlugLockedAfterPublish");
            }

            var slugTaken = await _context.ServicePages
                .AnyAsync(s => s.Id != id && s.Slug.ToLower() == normalizedSlug, cancellationToken);
            if (slugTaken)
            {
                throw new BusinessRuleException("الرابط (Slug) مستخدم بالفعل في صفحة أخرى.", "DuplicateSlug");
            }

            entity.Slug = normalizedSlug;
        }

        if (request.IsPublished)
        {
            ValidatePublishRequirements(entity.CoverImageUrl, request.Translations);
        }

        var wasPublished = entity.IsPublished;
        entity.IconKey = request.IconKey.Trim().ToLowerInvariant();
        entity.SortOrder = request.SortOrder;
        entity.ShowOnHome = request.ShowOnHome;
        entity.HomeSortOrder = request.HomeSortOrder;
        entity.ShowInNavigation = request.ShowInNavigation;
        entity.IsPublished = request.IsPublished;
        entity.CtaMode = request.CtaMode;
        entity.CtaCustomUrl = request.CtaMode == ServicePageCtaMode.Custom ? NormalizeOptional(request.CtaCustomUrl) : null;
        entity.RowVersion = Guid.NewGuid().ToString("N");
        entity.LastModifiedBy = adminEmail;
        entity.LastModifiedAtUtc = DateTime.UtcNow;

        ApplyTranslations(entity, request.Translations);
        await ApplyBenefitsAsync(entity, request.Benefits, isNew: false, cancellationToken);
        await ApplyExhibitionsAsync(entity, request.ExhibitionIds, isNew: false, cancellationToken);

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        var evt = !wasPublished && entity.IsPublished
            ? SecurityEventType.ServicePagePublished
            : wasPublished && !entity.IsPublished
                ? SecurityEventType.ServicePageUnpublished
                : SecurityEventType.ServicePageUpdated;

        await _auditService.LogAsync(
            evt,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated ServicePage '{entity.Slug}' (Id={entity.Id}, Published={entity.IsPublished})",
            cancellationToken);

        return (await GetAdminByIdAsync(entity.Id, cancellationToken))!;
    }

    public async Task DeleteAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.ServicePages
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(ServicePage), id);

        var slug = entity.Slug;
        var oldUrl = entity.CoverImageUrl;
        var oldThumb = entity.CoverImageThumbUrl;

        _context.ServicePages.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);

        await SafeDeleteCoverIfUnreferencedAsync(oldUrl, oldThumb, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ServicePageDeleted,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Deleted ServicePage '{slug}' (Id={id})",
            cancellationToken);
    }

    public async Task ReorderAsync(
        ReorderServicePagesRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var pages = await _context.ServicePages.ToListAsync(cancellationToken);
        var orderMap = (request.OrderedIds ?? new List<Guid>())
            .Select((id, idx) => new { id, idx })
            .GroupBy(x => x.id)
            .ToDictionary(g => g.Key, g => g.First().idx);

        var nextOrder = orderMap.Count;
        foreach (var page in pages.OrderBy(p => orderMap.TryGetValue(p.Id, out var idx) ? idx : int.MaxValue).ThenBy(p => p.SortOrder))
        {
            page.SortOrder = orderMap.TryGetValue(page.Id, out var idx) ? idx : nextOrder++;
            page.LastModifiedBy = adminEmail;
            page.LastModifiedAtUtc = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ServicePageUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Reordered {pages.Count} service pages",
            cancellationToken);
    }

    public async Task<UploadServiceCoverResponse> UploadCoverAsync(
        Guid id,
        Stream fileStream,
        string originalFileName,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.ServicePages
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(ServicePage), id);

        var processed = await _imageProcessingService.ProcessAndSaveImageAsync(
            fileStream,
            originalFileName,
            "service-pages/covers",
            maxDimension: 1920,
            thumbWidth: 480,
            maxFileSizeBytes: ServicePagesConstants.MaxCoverFileSizeBytes,
            minWidth: ServicePagesConstants.MinCoverWidth,
            minHeight: ServicePagesConstants.MinCoverHeight,
            cancellationToken: cancellationToken);

        var oldUrl = entity.CoverImageUrl;
        var oldThumb = entity.CoverImageThumbUrl;

        entity.CoverImageUrl = processed.Url;
        entity.CoverImageThumbUrl = processed.ThumbUrl;
        entity.CoverImageWidth = processed.Width;
        entity.CoverImageHeight = processed.Height;
        entity.RowVersion = Guid.NewGuid().ToString("N");
        entity.LastModifiedBy = adminEmail;
        entity.LastModifiedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);
        await SafeDeleteCoverIfUnreferencedAsync(oldUrl, oldThumb, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ServicePageUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Uploaded cover image for ServicePage '{entity.Slug}' ({processed.Width}x{processed.Height})",
            cancellationToken);

        return new UploadServiceCoverResponse
        {
            CoverImageUrl = processed.Url,
            CoverImageThumbUrl = processed.ThumbUrl,
            CoverImageWidth = processed.Width,
            CoverImageHeight = processed.Height,
            RowVersion = entity.RowVersion
        };
    }

    public async Task<string> RemoveCoverAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.ServicePages
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(ServicePage), id);

        var oldUrl = entity.CoverImageUrl;
        var oldThumb = entity.CoverImageThumbUrl;

        entity.CoverImageUrl = null;
        entity.CoverImageThumbUrl = null;
        entity.CoverImageWidth = null;
        entity.CoverImageHeight = null;
        entity.RowVersion = Guid.NewGuid().ToString("N");
        entity.LastModifiedBy = adminEmail;
        entity.LastModifiedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);
        await SafeDeleteCoverIfUnreferencedAsync(oldUrl, oldThumb, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ServicePageUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Removed cover image from ServicePage '{entity.Slug}'",
            cancellationToken);

        return entity.RowVersion;
    }

    private async Task SafeDeleteCoverIfUnreferencedAsync(
        string? imageUrl,
        string? thumbUrl,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(imageUrl)) return;

        var referencedByService = await _context.ServicePages
            .AnyAsync(s => s.CoverImageUrl == imageUrl || s.CoverImageThumbUrl == imageUrl, cancellationToken);
        var referencedByGallery = await _context.GalleryImages
            .AnyAsync(g => g.ImageUrl == imageUrl || g.ThumbUrl == imageUrl, cancellationToken);

        if (!referencedByService && !referencedByGallery)
        {
            await _imageProcessingService.DeleteProcessedImageAsync(imageUrl, thumbUrl, cancellationToken);
        }
    }

    private static void ValidatePublishRequirements(
        string? coverImageUrl,
        List<AdminServicePageTranslationDto>? translations)
    {
        if (string.IsNullOrWhiteSpace(coverImageUrl)) return;

        var ar = translations?.FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase));
        if (string.IsNullOrWhiteSpace(ar?.CoverImageAlt))
        {
            throw new BusinessRuleException(
                "النص البديل لصورة الغلاف (Alt Text) بالعربية مطلوب عند نشر صفحة تحتوي على صورة غلاف.",
                "CoverAltRequired");
        }
    }

    private void ApplyTranslations(ServicePage entity, List<AdminServicePageTranslationDto>? incoming)
    {
        foreach (var item in incoming ?? new List<AdminServicePageTranslationDto>())
        {
            var loc = NormalizeLocale(item.Locale);
            var existing = entity.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Title = item.Title.Trim();
                existing.ShortDescription = NormalizeOptional(item.ShortDescription);
                existing.Description = NormalizeOptional(item.Description);
                existing.Intro = NormalizeOptional(item.Intro);
                existing.CoverImageAlt = NormalizeOptional(item.CoverImageAlt);
                existing.SeoTitle = NormalizeOptional(item.SeoTitle);
                existing.SeoDescription = NormalizeOptional(item.SeoDescription);
                existing.ExhibitionsSectionTitle = NormalizeOptional(item.ExhibitionsSectionTitle);
                existing.EmptyTitle = NormalizeOptional(item.EmptyTitle);
                existing.EmptyText = NormalizeOptional(item.EmptyText);
                existing.CtaTitle = NormalizeOptional(item.CtaTitle);
                existing.CtaText = NormalizeOptional(item.CtaText);
                existing.CtaButtonLabel = NormalizeOptional(item.CtaButtonLabel);
            }
            else
            {
                var created = new ServicePageTranslation
                {
                    ServicePageId = entity.Id,
                    Locale = loc,
                    Title = item.Title.Trim(),
                    ShortDescription = NormalizeOptional(item.ShortDescription),
                    Description = NormalizeOptional(item.Description),
                    Intro = NormalizeOptional(item.Intro),
                    CoverImageAlt = NormalizeOptional(item.CoverImageAlt),
                    SeoTitle = NormalizeOptional(item.SeoTitle),
                    SeoDescription = NormalizeOptional(item.SeoDescription),
                    ExhibitionsSectionTitle = NormalizeOptional(item.ExhibitionsSectionTitle),
                    EmptyTitle = NormalizeOptional(item.EmptyTitle),
                    EmptyText = NormalizeOptional(item.EmptyText),
                    CtaTitle = NormalizeOptional(item.CtaTitle),
                    CtaText = NormalizeOptional(item.CtaText),
                    CtaButtonLabel = NormalizeOptional(item.CtaButtonLabel)
                };
                entity.Translations.Add(created);
                _context.ServicePageTranslations.Add(created);
            }
        }
    }

    private async Task ApplyBenefitsAsync(
        ServicePage entity,
        List<AdminServiceBenefitDto>? incoming,
        bool isNew,
        CancellationToken cancellationToken)
    {
        if (!isNew && entity.Benefits.Count > 0)
        {
            _context.ServicePageBenefits.RemoveRange(entity.Benefits);
            entity.Benefits.Clear();
        }

        var items = incoming ?? new List<AdminServiceBenefitDto>();
        for (int i = 0; i < items.Count; i++)
        {
            var dto = items[i];
            var benefit = new ServicePageBenefit
            {
                ServicePageId = entity.Id,
                IconKey = dto.IconKey.Trim().ToLowerInvariant(),
                SortOrder = i
            };

            foreach (var tr in dto.Translations ?? new List<AdminServiceBenefitTranslationDto>())
            {
                var trEntity = new ServicePageBenefitTranslation
                {
                    ServicePageBenefitId = benefit.Id,
                    Locale = NormalizeLocale(tr.Locale),
                    Title = tr.Title.Trim(),
                    Description = NormalizeOptional(tr.Description)
                };
                benefit.Translations.Add(trEntity);
                _context.ServicePageBenefitTranslations.Add(trEntity);
            }

            entity.Benefits.Add(benefit);
            _context.ServicePageBenefits.Add(benefit);
        }

        await Task.CompletedTask;
    }

    private async Task ApplyExhibitionsAsync(
        ServicePage entity,
        List<Guid>? exhibitionIds,
        bool isNew,
        CancellationToken cancellationToken)
    {
        if (!isNew && entity.Exhibitions.Count > 0)
        {
            _context.ServicePageExhibitions.RemoveRange(entity.Exhibitions);
            entity.Exhibitions.Clear();
        }

        var distinctIds = (exhibitionIds ?? new List<Guid>()).Distinct().ToList();
        if (distinctIds.Count == 0) return;

        var validIds = await _context.Exhibitions
            .Where(e => distinctIds.Contains(e.Id))
            .Select(e => e.Id)
            .ToListAsync(cancellationToken);

        var validSet = validIds.ToHashSet();
        int order = 0;
        foreach (var exId in distinctIds)
        {
            if (!validSet.Contains(exId)) continue;
            var joinRow = new ServicePageExhibition
            {
                ServicePageId = entity.Id,
                ExhibitionId = exId,
                SortOrder = order++
            };
            entity.Exhibitions.Add(joinRow);
            _context.ServicePageExhibitions.Add(joinRow);
        }
    }

    private static PublicServiceCtaDto? BuildPublicCta(
        ServicePage page,
        ServicePageTranslation? tr,
        string? siteWhatsApp)
    {
        var title = tr?.CtaTitle;
        var text = tr?.CtaText;
        var label = tr?.CtaButtonLabel;

        string? href = page.CtaMode switch
        {
            ServicePageCtaMode.WhatsApp => BuildWhatsAppHref(siteWhatsApp),
            ServicePageCtaMode.Contact => "/#newsletter",
            ServicePageCtaMode.Custom => Uri.TryCreate(page.CtaCustomUrl, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps
                ? uri.ToString()
                : null,
            _ => null
        };

        if (string.IsNullOrWhiteSpace(title) && string.IsNullOrWhiteSpace(text) && string.IsNullOrWhiteSpace(href))
        {
            return null;
        }

        return new PublicServiceCtaDto
        {
            Mode = page.CtaMode.ToString(),
            Title = title,
            Text = text,
            ButtonLabel = string.IsNullOrWhiteSpace(href) ? null : label,
            Href = href
        };
    }

    private static string? BuildWhatsAppHref(string? rawWhatsApp)
    {
        if (string.IsNullOrWhiteSpace(rawWhatsApp)) return null;
        var digits = new string(rawWhatsApp.Where(char.IsDigit).ToArray());
        return string.IsNullOrWhiteSpace(digits) ? null : $"https://wa.me/{digits}";
    }

    private static AdminServicePageDetailDto MapAdminDetailDto(ServicePage page)
    {
        return new AdminServicePageDetailDto
        {
            Id = page.Id,
            Slug = page.Slug,
            IsSlugLocked = page.IsPublished,
            IconKey = page.IconKey,
            SortOrder = page.SortOrder,
            ShowOnHome = page.ShowOnHome,
            HomeSortOrder = page.HomeSortOrder,
            ShowInNavigation = page.ShowInNavigation,
            IsPublished = page.IsPublished,
            CoverImageUrl = page.CoverImageUrl,
            CoverImageThumbUrl = page.CoverImageThumbUrl,
            CoverImageWidth = page.CoverImageWidth,
            CoverImageHeight = page.CoverImageHeight,
            CtaMode = page.CtaMode,
            CtaCustomUrl = page.CtaCustomUrl,
            RowVersion = page.RowVersion,
            CreatedAtUtc = page.CreatedAtUtc,
            LastModifiedAtUtc = page.LastModifiedAtUtc,
            Translations = ServicePagesConstants.SupportedLocales.Select(loc =>
            {
                var tr = page.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                return new AdminServicePageTranslationDto
                {
                    Locale = loc,
                    Title = tr?.Title ?? string.Empty,
                    ShortDescription = tr?.ShortDescription,
                    Description = tr?.Description,
                    Intro = tr?.Intro,
                    CoverImageAlt = tr?.CoverImageAlt,
                    SeoTitle = tr?.SeoTitle,
                    SeoDescription = tr?.SeoDescription,
                    ExhibitionsSectionTitle = tr?.ExhibitionsSectionTitle,
                    EmptyTitle = tr?.EmptyTitle,
                    EmptyText = tr?.EmptyText,
                    CtaTitle = tr?.CtaTitle,
                    CtaText = tr?.CtaText,
                    CtaButtonLabel = tr?.CtaButtonLabel
                };
            }).ToList(),
            Benefits = page.Benefits
                .OrderBy(b => b.SortOrder)
                .ThenBy(b => b.Id)
                .Select(b => new AdminServiceBenefitDto
                {
                    Id = b.Id,
                    IconKey = b.IconKey,
                    SortOrder = b.SortOrder,
                    Translations = ServicePagesConstants.SupportedLocales.Select(loc =>
                    {
                        var tr = b.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                        return new AdminServiceBenefitTranslationDto
                        {
                            Locale = loc,
                            Title = tr?.Title ?? string.Empty,
                            Description = tr?.Description
                        };
                    }).ToList()
                }).ToList(),
            Exhibitions = page.Exhibitions
                .Where(se => se.Exhibition != null)
                .OrderBy(se => se.SortOrder)
                .Select(se =>
                {
                    var ex = se.Exhibition;
                    var (tr, _) = ResolveTranslation(ex.Translations, "ar");
                    var status = ex.CalculateTemporalStatus();
                    return new AdminServiceExhibitionDto
                    {
                        ExhibitionId = ex.Id,
                        Title = tr?.Name ?? ex.Id.ToString(),
                        Slug = tr?.Slug ?? ex.Id.ToString(),
                        IsPublished = ex.Status == ExhibitionStatus.Published,
                        TemporalStatus = (int)status,
                        StartDate = ex.StartDate,
                        EndDate = ex.EndDate,
                        CoverImageUrl = ex.CoverImageUrl,
                        SortOrder = se.SortOrder
                    };
                }).ToList()
        };
    }

    private static ExhibitionListDto MapExhibitionListDto(
        Exhibition ex,
        TemporalStatus status,
        string locale)
    {
        var (tr, resolvedLoc) = ResolveTranslation(ex.Translations, locale);
        var venueTr = ex.Venue != null ? ResolveTranslation(ex.Venue.Translations, locale).Translation : null;

        return new ExhibitionListDto
        {
            Id = ex.Id,
            Name = tr?.Name ?? ex.Id.ToString(),
            Slug = tr?.Slug ?? ex.Id.ToString(),
            ShortDescription = tr?.ShortDescription,
            ResolvedLocale = resolvedLoc,
            StartDate = ex.StartDate,
            EndDate = ex.EndDate,
            TimeZoneId = ex.TimeZoneId,
            TemporalStatus = status,
            EditionYear = ex.StartDate.Year,
            EditionNumber = ex.EditionNumber,
            IsFeatured = ex.IsFeatured,
            CoverImageUrl = ex.CoverImageUrl,
            OrganizerName = ex.OrganizerName,
            VenueId = ex.VenueId,
            VenueName = venueTr?.Name ?? string.Empty,
            City = venueTr?.City ?? string.Empty,
            Country = venueTr?.Country ?? string.Empty,
            Sectors = ex.ExhibitionSectors
                .Where(es => es.Sector != null)
                .Select(es =>
                {
                    var secTr = ResolveTranslation(es.Sector.Translations, locale).Translation;
                    return new SectorBriefDto
                    {
                        Id = es.Sector.Id,
                        Name = secTr?.Name ?? string.Empty,
                        Slug = secTr?.Slug ?? string.Empty,
                        IconUrl = es.Sector.IconUrl
                    };
                }).ToList()
        };
    }

    private static string NormalizeLocale(string? locale)
    {
        var loc = (locale ?? "ar").Trim().ToLowerInvariant();
        return ServicePagesConstants.SupportedLocales.Contains(loc) ? loc : "ar";
    }

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static (T? Translation, string ResolvedLocale) ResolveTranslation<T>(
        ICollection<T> translations,
        string requestedLocale) where T : class
    {
        if (translations.Count == 0) return (null, requestedLocale);

        static string GetLocale(T item) =>
            item.GetType().GetProperty("Locale")?.GetValue(item)?.ToString() ?? string.Empty;

        var exact = translations.FirstOrDefault(t => GetLocale(t).Equals(requestedLocale, StringComparison.OrdinalIgnoreCase));
        if (exact != null) return (exact, requestedLocale);

        var en = translations.FirstOrDefault(t => GetLocale(t).Equals("en", StringComparison.OrdinalIgnoreCase));
        if (en != null) return (en, "en");

        var first = translations.First();
        return (first, GetLocale(first));
    }

    private static void ValidateIfMatch(string currentRowVersion, string? ifMatchHeader)
    {
        if (string.IsNullOrWhiteSpace(ifMatchHeader)) return;
        var cleaned = ifMatchHeader.Trim().Trim('"');
        if (!string.Equals(cleaned, "*", StringComparison.Ordinal) &&
            !string.Equals(cleaned, currentRowVersion, StringComparison.Ordinal))
        {
            throw new ConcurrencyConflictException(isPreconditionFailed: true);
        }
    }
}
