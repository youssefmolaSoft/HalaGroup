using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.HomeSections.Dtos;
using Booths.Application.HomeSections.Interfaces;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public class HomeSectionsService : IHomeSectionsService
{
    private readonly BoothsDbContext _context;
    private readonly ISiteSettingsService _siteSettingsService;
    private readonly ISecurityAuditService _auditService;

    public HomeSectionsService(
        BoothsDbContext context,
        ISiteSettingsService siteSettingsService,
        ISecurityAuditService auditService)
    {
        _context = context;
        _siteSettingsService = siteSettingsService;
        _auditService = auditService;
    }

    // =====================================================================
    // PUBLIC QUERIES (Projections only, no N+1, no admin-only fields)
    // =====================================================================

    public async Task<PublicHomeSectionsDto> GetPublicSectionsAsync(
        string locale,
        CancellationToken cancellationToken = default)
    {
        var normalizedLocale = NormalizeLocale(locale);

        var sectionSettings = await _context.HomeSectionSettings
            .AsNoTracking()
            .Select(s => new
            {
                s.SectionKey,
                s.IsVisible,
                Translations = s.Translations.Select(t => new { t.Locale, t.Title, t.Subtitle }).ToList()
            })
            .ToListAsync(cancellationToken);

        // 1. Services
        PublicHomeServicesSectionDto? servicesSection = null;
        var svcMeta = sectionSettings.FirstOrDefault(s => s.SectionKey == HomeSectionKey.Services);
        if (svcMeta is { IsVisible: true })
        {
            var svcItemsRaw = await _context.ServicePages
                .AsNoTracking()
                .Where(sp => sp.IsPublished && sp.ShowOnHome)
                .OrderBy(sp => sp.HomeSortOrder)
                .Take(HomeSectionsConstants.MaxHomeServices)
                .Select(sp => new
                {
                    sp.Id,
                    sp.Slug,
                    sp.IconKey,
                    Translations = sp.Translations.Select(t => new { t.Locale, t.Title, t.ShortDescription }).ToList()
                })
                .ToListAsync(cancellationToken);

            if (svcItemsRaw.Count > 0)
            {
                var (secTitle, secSub) = ResolveSectionTitleSubtitle(svcMeta.Translations, normalizedLocale, x => x.Locale, x => x.Title, x => x.Subtitle);
                servicesSection = new PublicHomeServicesSectionDto
                {
                    IsVisible = true,
                    Title = secTitle,
                    Subtitle = secSub,
                    Items = svcItemsRaw.Select(sp =>
                    {
                        return new PublicHomeServiceItemDto
                        {
                            Id = sp.Id,
                            Slug = sp.Slug,
                            IconKey = sp.IconKey,
                            Title = PickTranslation(sp.Translations, normalizedLocale, x => x.Locale, x => !string.IsNullOrWhiteSpace(x.Title))?.Title ?? sp.Slug,
                            ShortDescription = PickTranslation(sp.Translations, normalizedLocale, x => x.Locale, x => !string.IsNullOrWhiteSpace(x.ShortDescription))?.ShortDescription,
                            Href = $"/services/{sp.Slug}"
                        };
                    }).ToList()
                };
            }
        }

        // 2. Testimonials
        PublicHomeTestimonialsSectionDto? testimonialsSection = null;
        var testMeta = sectionSettings.FirstOrDefault(s => s.SectionKey == HomeSectionKey.Testimonials);
        if (testMeta is { IsVisible: true })
        {
            var testItemsRaw = await _context.Testimonials
                .AsNoTracking()
                .Where(t => t.IsActive)
                .OrderBy(t => t.SortOrder)
                .Select(t => new
                {
                    t.Id,
                    t.AuthorName,
                    t.Rating,
                    t.AvatarUrl,
                    Translations = t.Translations.Select(tr => new { tr.Locale, tr.AuthorRole, tr.Quote }).ToList()
                })
                .ToListAsync(cancellationToken);

            if (testItemsRaw.Count > 0)
            {
                var (secTitle, secSub) = ResolveSectionTitleSubtitle(testMeta.Translations, normalizedLocale, x => x.Locale, x => x.Title, x => x.Subtitle);
                testimonialsSection = new PublicHomeTestimonialsSectionDto
                {
                    IsVisible = true,
                    Title = secTitle,
                    Subtitle = secSub,
                    Items = testItemsRaw.Select(t =>
                    {
                        var trans = PickTranslation(t.Translations, normalizedLocale, x => x.Locale, x => !string.IsNullOrWhiteSpace(x.Quote));
                        return new PublicTestimonialItemDto
                        {
                            Id = t.Id,
                            AuthorName = t.AuthorName,
                            AuthorRole = trans?.AuthorRole,
                            Quote = trans?.Quote ?? string.Empty,
                            Rating = t.Rating,
                            AvatarUrl = t.AvatarUrl
                        };
                    }).ToList()
                };
            }
        }

        // 3. Gallery
        PublicHomeGallerySectionDto? gallerySection = null;
        var galMeta = sectionSettings.FirstOrDefault(s => s.SectionKey == HomeSectionKey.Gallery);
        if (galMeta is { IsVisible: true })
        {
            var galItemsRaw = await _context.GalleryImages
                .AsNoTracking()
                .Where(g => g.IsActive)
                .OrderBy(g => g.SortOrder)
                .Take(HomeSectionsConstants.MaxActiveGalleryImages)
                .Select(g => new
                {
                    g.Id,
                    g.ImageUrl,
                    g.ThumbUrl,
                    g.Width,
                    g.Height,
                    Translations = g.Translations.Select(tr => new { tr.Locale, tr.AltText, tr.Caption }).ToList()
                })
                .ToListAsync(cancellationToken);

            if (galItemsRaw.Count > 0)
            {
                var (secTitle, secSub) = ResolveSectionTitleSubtitle(galMeta.Translations, normalizedLocale, x => x.Locale, x => x.Title, x => x.Subtitle);
                gallerySection = new PublicHomeGallerySectionDto
                {
                    IsVisible = true,
                    Title = secTitle,
                    Subtitle = secSub,
                    Items = galItemsRaw.Select(g =>
                    {
                        var trans = PickTranslation(g.Translations, normalizedLocale, x => x.Locale, x => !string.IsNullOrWhiteSpace(x.AltText));
                        return new PublicGalleryImageItemDto
                        {
                            Id = g.Id,
                            ImageUrl = g.ImageUrl,
                            ThumbUrl = g.ThumbUrl,
                            Width = g.Width,
                            Height = g.Height,
                            AltText = trans?.AltText ?? string.Empty,
                            Caption = trans?.Caption
                        };
                    }).ToList()
                };
            }
        }

        // 4. Contact CTA
        PublicHomeContactCtaDto? contactCtaSection = null;
        var ctaRaw = await _context.HomeContactCtas
            .AsNoTracking()
            .Where(c => c.IsVisible)
            .Select(c => new
            {
                Translations = c.Translations.Select(t => new { t.Locale, t.Title, t.Intro }).ToList(),
                Benefits = c.Benefits
                    .OrderBy(b => b.SortOrder)
                    .Select(b => new
                    {
                        b.Id,
                        b.IconKey,
                        Translations = b.Translations.Select(bt => new { bt.Locale, bt.Title, bt.Description }).ToList()
                    }).ToList()
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (ctaRaw != null)
        {
            var ctaTrans = PickTranslation(ctaRaw.Translations, normalizedLocale, x => x.Locale, x => !string.IsNullOrWhiteSpace(x.Title));
            var featuredRaw = await _context.Testimonials
                .AsNoTracking()
                .Where(t => t.IsFeatured && t.IsActive)
                .Select(t => new
                {
                    t.Id,
                    t.AuthorName,
                    t.Rating,
                    t.AvatarUrl,
                    Translations = t.Translations.Select(tr => new { tr.Locale, tr.AuthorRole, tr.Quote }).ToList()
                })
                .FirstOrDefaultAsync(cancellationToken);

            PublicTestimonialItemDto? featuredDto = null;
            if (featuredRaw != null)
            {
                var ft = PickTranslation(featuredRaw.Translations, normalizedLocale, x => x.Locale);
                featuredDto = new PublicTestimonialItemDto
                {
                    Id = featuredRaw.Id,
                    AuthorName = featuredRaw.AuthorName,
                    AuthorRole = ft?.AuthorRole,
                    Quote = ft?.Quote ?? string.Empty,
                    Rating = featuredRaw.Rating,
                    AvatarUrl = featuredRaw.AvatarUrl
                };
            }

            var siteSettings = await _siteSettingsService.GetPublicAsync(normalizedLocale, cancellationToken);

            contactCtaSection = new PublicHomeContactCtaDto
            {
                IsVisible = true,
                Title = ctaTrans?.Title ?? string.Empty,
                Intro = ctaTrans?.Intro,
                Benefits = ctaRaw.Benefits.Select(b =>
                {
                    var bt = PickTranslation(b.Translations, normalizedLocale, x => x.Locale);
                    return new PublicCtaBenefitDto
                    {
                        Id = b.Id,
                        IconKey = b.IconKey,
                        Title = bt?.Title ?? string.Empty,
                        Description = bt?.Description
                    };
                }).ToList(),
                FeaturedTestimonial = featuredDto,
                Contact = new PublicCtaContactInfoDto
                {
                    Phone = siteSettings.Phone,
                    Email = siteSettings.Email,
                    WhatsAppNumber = siteSettings.WhatsAppNumber,
                    WhatsAppNote = siteSettings.WhatsAppNote
                }
            };
        }

        // 4. Stats
        PublicHomeStatsSectionDto? statsSection = null;
        var statsMeta = sectionSettings.FirstOrDefault(s => s.SectionKey == HomeSectionKey.Stats);
        if (statsMeta == null || statsMeta.IsVisible)
        {
            var statsRaw = await _context.HomeStatItems
                .AsNoTracking()
                .Where(s => s.IsVisible)
                .OrderBy(s => s.SortOrder)
                .Select(s => new
                {
                    s.Id,
                    s.Value,
                    s.Suffix,
                    Translations = s.Translations.Select(t => new { t.Locale, t.Label }).ToList()
                })
                .ToListAsync(cancellationToken);

            if (statsRaw.Count > 0)
            {
                statsSection = new PublicHomeStatsSectionDto
                {
                    IsVisible = true,
                    Items = statsRaw.Select(s =>
                    {
                        var st = PickTranslation(s.Translations, normalizedLocale, x => x.Locale);
                        return new PublicStatItemDto
                        {
                            Id = s.Id,
                            Value = s.Value,
                            Suffix = s.Suffix,
                            Label = st?.Label ?? string.Empty
                        };
                    }).ToList()
                };
            }
        }

        return new PublicHomeSectionsDto
        {
            ResolvedLocale = normalizedLocale,
            Services = servicesSection,
            Testimonials = testimonialsSection,
            Gallery = gallerySection,
            Stats = statsSection,
            ContactCta = contactCtaSection
        };
    }

    public async Task<PublicServicePageDetailDto?> GetPublicServiceBySlugAsync(
        string slug,
        string locale,
        CancellationToken cancellationToken = default)
    {
        var normalizedLocale = NormalizeLocale(locale);
        var cleanSlug = slug.Trim().ToLowerInvariant();

        var service = await _context.ServicePages
            .AsNoTracking()
            .Where(s => s.IsPublished && s.Slug == cleanSlug)
            .Select(s => new
            {
                s.Id,
                s.Slug,
                s.IconKey,
                Translations = s.Translations.Select(t => new { t.Locale, t.Title, t.ShortDescription, t.Description }).ToList()
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (service == null) return null;

        var trans = PickTranslation(service.Translations, normalizedLocale, x => x.Locale);
        return new PublicServicePageDetailDto
        {
            Id = service.Id,
            Slug = service.Slug,
            IconKey = service.IconKey,
            Title = trans?.Title ?? service.Slug,
            ShortDescription = trans?.ShortDescription,
            Description = trans?.Description,
            ResolvedLocale = trans?.Locale ?? normalizedLocale
        };
    }

    // =====================================================================
    // ADMIN: SERVICES SECTION
    // =====================================================================

    public async Task<AdminHomeServicesSectionDto> GetAdminServicesAsync(CancellationToken cancellationToken = default)
    {
        var section = await LoadOrThrowSectionAsync(HomeSectionKey.Services, cancellationToken);
        var services = await _context.ServicePages
            .AsNoTracking()
            .Include(s => s.Translations)
            .OrderBy(s => s.HomeSortOrder)
            .ThenBy(s => s.Slug)
            .ToListAsync(cancellationToken);

        return new AdminHomeServicesSectionDto
        {
            Section = MapSectionMeta(section),
            Services = services.Select(s => new AdminServicePageItemDto
            {
                Id = s.Id,
                Slug = s.Slug,
                IconKey = s.IconKey,
                ShowOnHome = s.ShowOnHome,
                HomeSortOrder = s.HomeSortOrder,
                IsPublished = s.IsPublished,
                TitleAr = s.Translations.FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))?.Title ?? s.Slug,
                TitleEn = s.Translations.FirstOrDefault(t => t.Locale.Equals("en", StringComparison.OrdinalIgnoreCase))?.Title ?? s.Slug
            }).ToList()
        };
    }

    public async Task<AdminHomeServicesSectionDto> UpdateServicesAsync(
        UpdateHomeServicesSectionRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var section = await _context.HomeSectionSettings
            .Include(s => s.Translations)
            .FirstOrDefaultAsync(s => s.SectionKey == HomeSectionKey.Services, cancellationToken)
            ?? throw new NotFoundException("HomeSectionSetting", "Services");

        EnsureConcurrency(section.RowVersion, request.RowVersion, ifMatchHeader);
        _context.Entry(section).Property(s => s.RowVersion).OriginalValue = section.RowVersion;

        section.IsVisible = request.IsVisible;
        section.RowVersion = Guid.NewGuid().ToString("N");
        section.LastModifiedBy = adminEmail;
        section.LastModifiedAtUtc = DateTime.UtcNow;

        UpsertSectionTranslations(section, request.Translations);

        var allServices = await _context.ServicePages.ToListAsync(cancellationToken);
        foreach (var placement in request.Services ?? new List<UpdateHomeServicePlacementDto>())
        {
            var svc = allServices.FirstOrDefault(s => s.Id == placement.Id);
            if (svc == null) continue;
            if (placement.ShowOnHome && !svc.IsPublished)
            {
                throw new BusinessRuleException("لا يمكن عرض خدمة غير منشورة في الصفحة الرئيسية.", "UnpublishedService");
            }
            svc.ShowOnHome = placement.ShowOnHome;
            svc.HomeSortOrder = placement.HomeSortOrder;
            svc.LastModifiedBy = adminEmail;
            svc.LastModifiedAtUtc = DateTime.UtcNow;
        }

        if (allServices.Count(s => s.ShowOnHome) > HomeSectionsConstants.MaxHomeServices)
        {
            throw new BusinessRuleException(
                $"الحد الأقصى للخدمات المعروضة في الصفحة الرئيسية هو {HomeSectionsConstants.MaxHomeServices} خدمات.",
                "MaxHomeServicesExceeded");
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        await _auditService.LogAsync(
            SecurityEventType.HomeServicesUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated Home Services section (IsVisible={section.IsVisible}, ActiveCount={allServices.Count(s => s.ShowOnHome)})",
            cancellationToken);

        return await GetAdminServicesAsync(cancellationToken);
    }

    // =====================================================================
    // ADMIN: TESTIMONIALS SECTION
    // =====================================================================

    public async Task<AdminTestimonialsSectionDto> GetAdminTestimonialsAsync(CancellationToken cancellationToken = default)
    {
        var section = await LoadOrThrowSectionAsync(HomeSectionKey.Testimonials, cancellationToken);
        var items = await _context.Testimonials
            .AsNoTracking()
            .Include(t => t.Translations)
            .OrderBy(t => t.SortOrder)
            .ThenBy(t => t.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        return new AdminTestimonialsSectionDto
        {
            Section = MapSectionMeta(section),
            Items = items.Select(MapTestimonialAdminDto).ToList()
        };
    }

    public async Task<AdminSectionMetaDto> UpdateTestimonialsSectionSettingsAsync(
        UpdateSectionSettingsRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var section = await _context.HomeSectionSettings
            .Include(s => s.Translations)
            .FirstOrDefaultAsync(s => s.SectionKey == HomeSectionKey.Testimonials, cancellationToken)
            ?? throw new NotFoundException("HomeSectionSetting", "Testimonials");

        EnsureConcurrency(section.RowVersion, request.RowVersion, ifMatchHeader);
        _context.Entry(section).Property(s => s.RowVersion).OriginalValue = section.RowVersion;

        section.IsVisible = request.IsVisible;
        section.RowVersion = Guid.NewGuid().ToString("N");
        section.LastModifiedBy = adminEmail;
        section.LastModifiedAtUtc = DateTime.UtcNow;

        UpsertSectionTranslations(section, request.Translations);

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        await _auditService.LogAsync(
            SecurityEventType.HomeTestimonialsUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated Testimonials section settings (IsVisible={section.IsVisible})",
            cancellationToken);

        return MapSectionMeta(section);
    }

    public async Task<AdminTestimonialDto> CreateTestimonialAsync(
        UpsertTestimonialRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = new Testimonial
        {
            Id = Guid.NewGuid(),
            AuthorName = request.AuthorName.Trim(),
            Rating = request.Rating,
            AvatarUrl = NormalizeOptional(request.AvatarUrl),
            IsActive = request.IsActive,
            IsFeatured = request.IsFeatured,
            SortOrder = request.SortOrder,
            RowVersion = Guid.NewGuid().ToString("N"),
            CreatedBy = adminEmail,
            CreatedAtUtc = DateTime.UtcNow
        };

        foreach (var tr in request.Translations ?? new List<AdminTestimonialTranslationDto>())
        {
            var loc = NormalizeLocale(tr.Locale);
            entity.Translations.Add(new TestimonialTranslation
            {
                TestimonialId = entity.Id,
                Locale = loc,
                AuthorRole = NormalizeOptional(tr.AuthorRole),
                Quote = tr.Quote.Trim()
            });
        }

        await SaveTestimonialWithFeaturedInvariantAsync(entity, isNew: true, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.HomeTestimonialsUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Created Testimonial '{entity.Id}' (Author='{entity.AuthorName}', Featured={entity.IsFeatured})",
            cancellationToken);

        return MapTestimonialAdminDto(entity);
    }

    public async Task<AdminTestimonialDto> UpdateTestimonialAsync(
        Guid id,
        UpsertTestimonialRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.Testimonials
            .Include(t => t.Translations)
            .FirstOrDefaultAsync(t => t.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(Testimonial), id);

        EnsureConcurrency(entity.RowVersion, request.RowVersion, ifMatchHeader);
        _context.Entry(entity).Property(t => t.RowVersion).OriginalValue = entity.RowVersion;

        entity.AuthorName = request.AuthorName.Trim();
        entity.Rating = request.Rating;
        entity.AvatarUrl = NormalizeOptional(request.AvatarUrl);
        entity.IsActive = request.IsActive;
        entity.IsFeatured = request.IsFeatured;
        entity.SortOrder = request.SortOrder;
        entity.RowVersion = Guid.NewGuid().ToString("N");
        entity.LastModifiedBy = adminEmail;
        entity.LastModifiedAtUtc = DateTime.UtcNow;

        foreach (var tr in request.Translations ?? new List<AdminTestimonialTranslationDto>())
        {
            var loc = NormalizeLocale(tr.Locale);
            var existing = entity.Translations.FirstOrDefault(x => x.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.AuthorRole = NormalizeOptional(tr.AuthorRole);
                existing.Quote = tr.Quote.Trim();
            }
            else
            {
                _context.TestimonialTranslations.Add(new TestimonialTranslation
                {
                    TestimonialId = entity.Id,
                    Locale = loc,
                    AuthorRole = NormalizeOptional(tr.AuthorRole),
                    Quote = tr.Quote.Trim()
                });
            }
        }

        try
        {
            await SaveTestimonialWithFeaturedInvariantAsync(entity, isNew: false, cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        await _auditService.LogAsync(
            SecurityEventType.HomeTestimonialsUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated Testimonial '{entity.Id}' (IsActive={entity.IsActive}, Featured={entity.IsFeatured})",
            cancellationToken);

        return MapTestimonialAdminDto(entity);
    }

    private async Task SaveTestimonialWithFeaturedInvariantAsync(
        Testimonial entity,
        bool isNew,
        CancellationToken cancellationToken)
    {
        var strategy = _context.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = _context.Database.IsRelational()
                ? await _context.Database.BeginTransactionAsync(cancellationToken)
                : null;

            if (entity.IsFeatured)
            {
                var existingFeatured = await _context.Testimonials
                    .Where(t => t.IsFeatured && t.Id != entity.Id)
                    .ToListAsync(cancellationToken);
                foreach (var old in existingFeatured)
                {
                    old.IsFeatured = false;
                }
            }

            if (isNew && _context.Entry(entity).State == EntityState.Detached)
            {
                _context.Testimonials.Add(entity);
            }

            await _context.SaveChangesAsync(cancellationToken);
            if (tx != null) await tx.CommitAsync(cancellationToken);
        });
    }

    public async Task DeleteTestimonialAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.Testimonials.FirstOrDefaultAsync(t => t.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(Testimonial), id);

        if (entity.IsFeatured)
        {
            throw new BusinessRuleException(
                "لا يمكن حذف رأي عميل مميز حالياً؛ يمكنك تعطيله (IsActive=false) أو إزالة التمييز أولاً.",
                "CannotDeleteFeaturedTestimonial");
        }

        _context.Testimonials.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.HomeTestimonialsUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Deleted Testimonial '{id}'",
            cancellationToken);
    }

    public async Task ReorderTestimonialsAsync(
        ReorderItemsRequest request,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var items = await _context.Testimonials.ToListAsync(cancellationToken);
        for (int i = 0; i < request.OrderedIds.Count; i++)
        {
            var match = items.FirstOrDefault(x => x.Id == request.OrderedIds[i]);
            if (match != null)
            {
                match.SortOrder = i;
                match.LastModifiedBy = adminEmail;
                match.LastModifiedAtUtc = DateTime.UtcNow;
            }
        }

        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.HomeTestimonialsUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Reordered {request.OrderedIds.Count} Testimonials",
            cancellationToken);
    }

    // =====================================================================
    // ADMIN: GALLERY SECTION
    // =====================================================================

    public async Task<AdminGallerySectionDto> GetAdminGalleryAsync(CancellationToken cancellationToken = default)
    {
        var section = await LoadOrThrowSectionAsync(HomeSectionKey.Gallery, cancellationToken);
        var images = await _context.GalleryImages
            .AsNoTracking()
            .Include(g => g.Translations)
            .OrderBy(g => g.SortOrder)
            .ThenBy(g => g.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        return new AdminGallerySectionDto
        {
            Section = MapSectionMeta(section),
            Images = images.Select(MapGalleryImageAdminDto).ToList()
        };
    }

    public async Task<AdminGallerySectionDto> UpdateGalleryAsync(
        UpdateGallerySectionRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var section = await _context.HomeSectionSettings
            .Include(s => s.Translations)
            .FirstOrDefaultAsync(s => s.SectionKey == HomeSectionKey.Gallery, cancellationToken)
            ?? throw new NotFoundException("HomeSectionSetting", "Gallery");

        EnsureConcurrency(section.RowVersion, request.RowVersion, ifMatchHeader);
        _context.Entry(section).Property(s => s.RowVersion).OriginalValue = section.RowVersion;

        section.IsVisible = request.IsVisible;
        section.RowVersion = Guid.NewGuid().ToString("N");
        section.LastModifiedBy = adminEmail;
        section.LastModifiedAtUtc = DateTime.UtcNow;

        UpsertSectionTranslations(section, request.Translations);

        var dbImages = await _context.GalleryImages
            .Include(g => g.Translations)
            .ToListAsync(cancellationToken);

        foreach (var imgReq in request.Images ?? new List<UpdateGalleryImageItemDto>())
        {
            var img = dbImages.FirstOrDefault(g => g.Id == imgReq.Id);
            if (img == null) continue;

            img.SortOrder = imgReq.SortOrder;
            img.IsActive = imgReq.IsActive;
            img.LastModifiedBy = adminEmail;
            img.LastModifiedAtUtc = DateTime.UtcNow;

            foreach (var tr in imgReq.Translations ?? new List<AdminGalleryImageTranslationDto>())
            {
                var loc = NormalizeLocale(tr.Locale);
                var existing = img.Translations.FirstOrDefault(x => x.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                if (existing != null)
                {
                    existing.AltText = tr.AltText.Trim();
                    existing.Caption = NormalizeOptional(tr.Caption);
                }
                else
                {
                    _context.GalleryImageTranslations.Add(new GalleryImageTranslation
                    {
                        GalleryImageId = img.Id,
                        Locale = loc,
                        AltText = tr.AltText.Trim(),
                        Caption = NormalizeOptional(tr.Caption)
                    });
                }
            }
        }

        if (dbImages.Count(g => g.IsActive) > HomeSectionsConstants.MaxActiveGalleryImages)
        {
            throw new BusinessRuleException(
                $"الحد الأقصى للصور النشطة هو {HomeSectionsConstants.MaxActiveGalleryImages} صورة.",
                "MaxGalleryImagesExceeded");
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        await _auditService.LogAsync(
            SecurityEventType.HomeGalleryUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated Gallery section (IsVisible={section.IsVisible}, ActiveImages={dbImages.Count(g => g.IsActive)})",
            cancellationToken);

        return await GetAdminGalleryAsync(cancellationToken);
    }

    public async Task<AdminGalleryImageDto> AddUploadedGalleryImageAsync(
        string imageUrl,
        string? thumbUrl,
        int width,
        int height,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var maxOrder = await _context.GalleryImages
            .Select(g => (int?)g.SortOrder)
            .MaxAsync(cancellationToken) ?? -1;

        var entity = new GalleryImage
        {
            Id = Guid.NewGuid(),
            ImageUrl = imageUrl,
            ThumbUrl = thumbUrl,
            Width = width,
            Height = height,
            SortOrder = maxOrder + 1,
            IsActive = false, // Stays inactive until AltText in default locale is filled and saved
            RowVersion = Guid.NewGuid().ToString("N"),
            CreatedBy = adminEmail,
            CreatedAtUtc = DateTime.UtcNow,
            Translations = HomeSectionsConstants.SupportedLocales.Select(loc => new GalleryImageTranslation
            {
                Locale = loc,
                AltText = string.Empty,
                Caption = null
            }).ToList()
        };

        _context.GalleryImages.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.HomeGalleryUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Uploaded GalleryImage '{entity.Id}' ({width}x{height})",
            cancellationToken);

        return MapGalleryImageAdminDto(entity);
    }

    public async Task DeleteGalleryImageAsync(
        Guid id,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.GalleryImages.FirstOrDefaultAsync(g => g.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(GalleryImage), id);

        _context.GalleryImages.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.HomeGalleryUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Deleted GalleryImage '{id}'",
            cancellationToken);
    }

    // =====================================================================
    // ADMIN: CONTACT CTA SECTION
    // =====================================================================

    public async Task<AdminHomeContactCtaDto> GetAdminContactCtaAsync(CancellationToken cancellationToken = default)
    {
        var cta = await _context.HomeContactCtas
            .AsNoTracking()
            .Include(c => c.Translations)
            .Include(c => c.Benefits)
                .ThenInclude(b => b.Translations)
            .AsSplitQuery()
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("HomeContactCta", "singleton");

        var featured = await _context.Testimonials
            .AsNoTracking()
            .Where(t => t.IsFeatured && t.IsActive)
            .Select(t => new
            {
                t.Id,
                t.AuthorName,
                t.Rating,
                t.AvatarUrl,
                Translations = t.Translations.Select(tr => new { tr.Locale, tr.AuthorRole, tr.Quote }).ToList()
            })
            .FirstOrDefaultAsync(cancellationToken);

        PublicTestimonialItemDto? featuredDto = null;
        if (featured != null)
        {
            var arTrans = PickTranslation(featured.Translations, "ar", x => x.Locale);
            featuredDto = new PublicTestimonialItemDto
            {
                Id = featured.Id,
                AuthorName = featured.AuthorName,
                AuthorRole = arTrans?.AuthorRole,
                Quote = arTrans?.Quote ?? string.Empty,
                Rating = featured.Rating,
                AvatarUrl = featured.AvatarUrl
            };
        }

        return new AdminHomeContactCtaDto
        {
            Id = cta.Id,
            IsVisible = cta.IsVisible,
            RowVersion = cta.RowVersion,
            LastModifiedAtUtc = cta.LastModifiedAtUtc,
            LastModifiedBy = cta.LastModifiedBy,
            Translations = HomeSectionsConstants.SupportedLocales.Select(loc =>
            {
                var tr = cta.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                return new AdminContactCtaTranslationDto
                {
                    Locale = loc,
                    Title = tr?.Title ?? string.Empty,
                    Intro = tr?.Intro
                };
            }).ToList(),
            Benefits = cta.Benefits
                .OrderBy(b => b.SortOrder)
                .Select(b => new AdminContactCtaBenefitDto
                {
                    Id = b.Id,
                    IconKey = b.IconKey,
                    SortOrder = b.SortOrder,
                    Translations = HomeSectionsConstants.SupportedLocales.Select(loc =>
                    {
                        var bt = b.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                        return new AdminContactCtaBenefitTranslationDto
                        {
                            Locale = loc,
                            Title = bt?.Title ?? string.Empty,
                            Description = bt?.Description
                        };
                    }).ToList()
                }).ToList(),
            FeaturedTestimonial = featuredDto
        };
    }

    public async Task<AdminHomeContactCtaDto> UpdateContactCtaAsync(
        UpdateHomeContactCtaRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var cta = await _context.HomeContactCtas
            .Include(c => c.Translations)
            .Include(c => c.Benefits)
                .ThenInclude(b => b.Translations)
            .AsSplitQuery()
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("HomeContactCta", "singleton");

        EnsureConcurrency(cta.RowVersion, request.RowVersion, ifMatchHeader);
        _context.Entry(cta).Property(c => c.RowVersion).OriginalValue = cta.RowVersion;

        cta.IsVisible = request.IsVisible;
        cta.RowVersion = Guid.NewGuid().ToString("N");
        cta.LastModifiedBy = adminEmail;
        cta.LastModifiedAtUtc = DateTime.UtcNow;

        foreach (var tr in request.Translations ?? new List<AdminContactCtaTranslationDto>())
        {
            var loc = NormalizeLocale(tr.Locale);
            var existing = cta.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Title = tr.Title.Trim();
                existing.Intro = NormalizeOptional(tr.Intro);
            }
            else
            {
                _context.HomeContactCtaTranslations.Add(new HomeContactCtaTranslation
                {
                    HomeContactCtaId = cta.Id,
                    Locale = loc,
                    Title = tr.Title.Trim(),
                    Intro = NormalizeOptional(tr.Intro)
                });
            }
        }

        if (cta.Benefits.Any())
        {
            _context.HomeContactCtaBenefits.RemoveRange(cta.Benefits);
        }

        var incomingBenefits = request.Benefits ?? new List<AdminContactCtaBenefitDto>();
        for (int i = 0; i < incomingBenefits.Count; i++)
        {
            var bReq = incomingBenefits[i];
            var benefit = new HomeContactCtaBenefit
            {
                HomeContactCtaId = cta.Id,
                IconKey = bReq.IconKey.Trim(),
                SortOrder = i,
                Translations = (bReq.Translations ?? new List<AdminContactCtaBenefitTranslationDto>()).Select(bt => new HomeContactCtaBenefitTranslation
                {
                    Locale = NormalizeLocale(bt.Locale),
                    Title = bt.Title.Trim(),
                    Description = NormalizeOptional(bt.Description)
                }).ToList()
            };
            _context.HomeContactCtaBenefits.Add(benefit);
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        await _auditService.LogAsync(
            SecurityEventType.HomeContactCtaUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated Home Contact CTA (IsVisible={cta.IsVisible}, Benefits={incomingBenefits.Count})",
            cancellationToken);

        return await GetAdminContactCtaAsync(cancellationToken);
    }

    // =====================================================================
    // ADMIN: STATS
    // =====================================================================

    public async Task<AdminHomeStatsSectionDto> GetAdminStatsAsync(CancellationToken cancellationToken = default)
    {
        var section = await _context.HomeSectionSettings
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.SectionKey == HomeSectionKey.Stats, cancellationToken);

        if (section == null)
        {
            section = new HomeSectionSetting
            {
                SectionKey = HomeSectionKey.Stats,
                IsVisible = true,
                RowVersion = Guid.NewGuid().ToString("N")
            };
            _context.HomeSectionSettings.Add(section);
            await _context.SaveChangesAsync(cancellationToken);
        }

        var items = await _context.HomeStatItems
            .AsNoTracking()
            .Include(x => x.Translations)
            .OrderBy(x => x.SortOrder)
            .ToListAsync(cancellationToken);

        return new AdminHomeStatsSectionDto
        {
            Id = section.Id,
            IsVisible = section.IsVisible,
            RowVersion = section.RowVersion,
            LastModifiedAtUtc = section.LastModifiedAtUtc,
            LastModifiedBy = section.LastModifiedBy,
            Items = items.Select(x => new AdminStatItemDto
            {
                Id = x.Id,
                Value = x.Value,
                Suffix = x.Suffix,
                SortOrder = x.SortOrder,
                IsVisible = x.IsVisible,
                Translations = HomeSectionsConstants.SupportedLocales.Select(loc =>
                {
                    var tr = x.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                    return new AdminStatItemTranslationDto
                    {
                        Locale = loc,
                        Label = tr?.Label ?? string.Empty
                    };
                }).ToList()
            }).ToList()
        };
    }

    public async Task<AdminHomeStatsSectionDto> UpdateStatsAsync(
        UpdateHomeStatsSectionRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var section = await _context.HomeSectionSettings
            .FirstOrDefaultAsync(s => s.SectionKey == HomeSectionKey.Stats, cancellationToken);

        if (section == null)
        {
            section = new HomeSectionSetting
            {
                SectionKey = HomeSectionKey.Stats,
                IsVisible = request.IsVisible,
                RowVersion = Guid.NewGuid().ToString("N")
            };
            _context.HomeSectionSettings.Add(section);
        }
        else
        {
            var expectedVersion = string.IsNullOrWhiteSpace(ifMatchHeader)
                ? request.RowVersion
                : ifMatchHeader.Trim().Trim('"');

            if (!string.IsNullOrWhiteSpace(expectedVersion) &&
                !string.Equals(expectedVersion, section.RowVersion, StringComparison.Ordinal))
            {
                throw new ConcurrencyConflictException();
            }

            section.IsVisible = request.IsVisible;
            section.RowVersion = Guid.NewGuid().ToString("N");
        }

        section.LastModifiedBy = adminEmail;

        var existingItems = await _context.HomeStatItems
            .Include(x => x.Translations)
            .ToListAsync(cancellationToken);
        _context.HomeStatItems.RemoveRange(existingItems);

        var incoming = request.Items ?? new List<AdminStatItemDto>();
        for (int i = 0; i < incoming.Count; i++)
        {
            var itemReq = incoming[i];
            var statItem = new HomeStatItem
            {
                Value = itemReq.Value,
                Suffix = NormalizeOptional(itemReq.Suffix) ?? "+",
                SortOrder = i,
                IsVisible = itemReq.IsVisible,
                Translations = (itemReq.Translations ?? new List<AdminStatItemTranslationDto>())
                    .Where(t => !string.IsNullOrWhiteSpace(t.Label))
                    .Select(t => new HomeStatItemTranslation
                    {
                        Locale = NormalizeLocale(t.Locale),
                        Label = t.Label.Trim()
                    })
                    .ToList()
            };
            _context.HomeStatItems.Add(statItem);
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        await _auditService.LogAsync(
            SecurityEventType.HomeContactCtaUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated Home Stats (IsVisible={section.IsVisible}, Items={incoming.Count})",
            cancellationToken);

        return await GetAdminStatsAsync(cancellationToken);
    }

    // =====================================================================
    // HELPERS
    // =====================================================================

    private async Task<HomeSectionSetting> LoadOrThrowSectionAsync(HomeSectionKey key, CancellationToken ct)
    {
        return await _context.HomeSectionSettings
            .AsNoTracking()
            .Include(s => s.Translations)
            .FirstOrDefaultAsync(s => s.SectionKey == key, ct)
            ?? throw new NotFoundException("HomeSectionSetting", key.ToString());
    }

    private static void EnsureConcurrency(string currentRowVersion, string? bodyRowVersion, string? ifMatchHeader)
    {
        var cleanIfMatch = string.IsNullOrWhiteSpace(ifMatchHeader) ? null : ifMatchHeader.Trim().Trim('"');
        var expected = cleanIfMatch ?? bodyRowVersion?.Trim();
        if (!string.IsNullOrWhiteSpace(expected) &&
            !string.Equals(currentRowVersion, expected, StringComparison.Ordinal))
        {
            throw new ConcurrencyConflictException(
                "تم تعديل البيانات بواسطة مستخدم آخر. يرجى تحديث الصفحة والمحاولة مرة أخرى.",
                isPreconditionFailed: cleanIfMatch != null);
        }
    }

    private void UpsertSectionTranslations(HomeSectionSetting section, IEnumerable<AdminSectionTranslationDto>? items)
    {
        foreach (var item in items ?? Enumerable.Empty<AdminSectionTranslationDto>())
        {
            var loc = NormalizeLocale(item.Locale);
            var existing = section.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Title = item.Title.Trim();
                existing.Subtitle = NormalizeOptional(item.Subtitle);
            }
            else
            {
                _context.HomeSectionTranslations.Add(new HomeSectionTranslation
                {
                    HomeSectionSettingId = section.Id,
                    Locale = loc,
                    Title = item.Title.Trim(),
                    Subtitle = NormalizeOptional(item.Subtitle)
                });
            }
        }
    }

    private static AdminSectionMetaDto MapSectionMeta(HomeSectionSetting s) => new()
    {
        Id = s.Id,
        IsVisible = s.IsVisible,
        RowVersion = s.RowVersion,
        LastModifiedAtUtc = s.LastModifiedAtUtc,
        LastModifiedBy = s.LastModifiedBy,
        Translations = HomeSectionsConstants.SupportedLocales.Select(loc =>
        {
            var tr = s.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            return new AdminSectionTranslationDto
            {
                Locale = loc,
                Title = tr?.Title ?? string.Empty,
                Subtitle = tr?.Subtitle
            };
        }).ToList()
    };

    private static AdminTestimonialDto MapTestimonialAdminDto(Testimonial t) => new()
    {
        Id = t.Id,
        AuthorName = t.AuthorName,
        Rating = t.Rating,
        AvatarUrl = t.AvatarUrl,
        IsActive = t.IsActive,
        IsFeatured = t.IsFeatured,
        SortOrder = t.SortOrder,
        RowVersion = t.RowVersion,
        LastModifiedAtUtc = t.LastModifiedAtUtc,
        LastModifiedBy = t.LastModifiedBy,
        Translations = HomeSectionsConstants.SupportedLocales.Select(loc =>
        {
            var tr = t.Translations.FirstOrDefault(x => x.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            return new AdminTestimonialTranslationDto
            {
                Locale = loc,
                AuthorRole = tr?.AuthorRole,
                Quote = tr?.Quote ?? string.Empty
            };
        }).ToList()
    };

    private static AdminGalleryImageDto MapGalleryImageAdminDto(GalleryImage g) => new()
    {
        Id = g.Id,
        ImageUrl = g.ImageUrl,
        ThumbUrl = g.ThumbUrl,
        Width = g.Width,
        Height = g.Height,
        SortOrder = g.SortOrder,
        IsActive = g.IsActive,
        RowVersion = g.RowVersion,
        Translations = HomeSectionsConstants.SupportedLocales.Select(loc =>
        {
            var tr = g.Translations.FirstOrDefault(x => x.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            return new AdminGalleryImageTranslationDto
            {
                Locale = loc,
                AltText = tr?.AltText ?? string.Empty,
                Caption = tr?.Caption
            };
        }).ToList()
    };

    private static T? PickTranslation<T>(
        IEnumerable<T> items,
        string requestedLocale,
        Func<T, string> localeSelector,
        Func<T, bool>? hasContent = null) where T : class
    {
        var list = hasContent == null ? items.ToList() : items.Where(hasContent).ToList();
        if (list.Count == 0) list = items.ToList();
        return list.FirstOrDefault(x => localeSelector(x).Equals(requestedLocale, StringComparison.OrdinalIgnoreCase))
            ?? list.FirstOrDefault(x => localeSelector(x).Equals("en", StringComparison.OrdinalIgnoreCase))
            ?? list.FirstOrDefault(x => localeSelector(x).Equals("ar", StringComparison.OrdinalIgnoreCase))
            ?? list.FirstOrDefault();
    }

    private static (string Title, string? Subtitle) ResolveSectionTitleSubtitle<T>(
        IEnumerable<T> items,
        string requestedLocale,
        Func<T, string> localeSelector,
        Func<T, string> titleSelector,
        Func<T, string?> subtitleSelector) where T : class
    {
        var picked = PickTranslation(items, requestedLocale, localeSelector);
        return picked == null ? (string.Empty, null) : (titleSelector(picked), subtitleSelector(picked));
    }

    private static string NormalizeLocale(string? locale)
    {
        if (string.IsNullOrWhiteSpace(locale)) return "ar";
        var n = locale.Trim().ToLowerInvariant();
        return n is "ar" or "en" or "tr" ? n : "ar";
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
