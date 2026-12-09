using System.Security.Cryptography;
using System.Text;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Helpers;
using Booths.Application.LegalPages;
using Booths.Application.LegalPages.Dtos;
using Booths.Application.LegalPages.Interfaces;
using Booths.Application.LegalPages.Validators;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using FluentValidation;
using FluentValidation.Results;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public class LegalPagesService : ILegalPagesService
{
    private readonly BoothsDbContext _context;
    private readonly ILegalPageHtmlSanitizer _sanitizer;
    private readonly ISecurityAuditService _auditService;
    private readonly TimeProvider _timeProvider;

    public LegalPagesService(
        BoothsDbContext context,
        ILegalPageHtmlSanitizer sanitizer,
        ISecurityAuditService auditService,
        TimeProvider timeProvider)
    {
        _context = context;
        _sanitizer = sanitizer;
        _auditService = auditService;
        _timeProvider = timeProvider;
    }

    public async Task<IReadOnlyList<PublicLegalNavItemDto>> GetPublicListAsync(
        string locale,
        CancellationToken cancellationToken = default)
    {
        var loc = LocaleHelper.NormalizeLocale(locale);
        var pages = await _context.LegalPages
            .AsNoTracking()
            .Where(p => p.IsPublished)
            .OrderBy(p => p.FooterOrder)
            .ThenBy(p => p.Slug)
            .Select(p => new
            {
                p.Id,
                p.Kind,
                p.Slug,
                p.ShowInFooter,
                p.FooterOrder,
                p.EffectiveDate,
                Translations = p.Translations
                    .Select(t => new { t.Locale, t.Title, t.ContentHtml })
                    .ToList()
            })
            .ToListAsync(cancellationToken);

        return pages.Select(p =>
        {
            var (tr, resolvedLoc) = LocaleHelper.ResolveTranslationOrDefault(
                p.Translations,
                loc,
                x => x.Locale,
                x => HasPublishableContent(x.Title, x.ContentHtml));

            return new PublicLegalNavItemDto
            {
                Id = p.Id,
                Kind = p.Kind,
                Slug = p.Slug,
                Title = tr?.Title ?? p.Slug,
                ShowInFooter = p.ShowInFooter,
                FooterOrder = p.FooterOrder,
                EffectiveDate = p.EffectiveDate,
                ResolvedLocale = resolvedLoc
            };
        }).ToList();
    }

    public async Task<PublicLegalPageDetailDto?> GetPublicBySlugAsync(
        string slug,
        string locale,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(slug)) return null;
        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var loc = LocaleHelper.NormalizeLocale(locale);

        var page = await _context.LegalPages
            .AsNoTracking()
            .Where(p => p.Slug.ToLower() == normalizedSlug && p.IsPublished)
            .Select(p => new PublicProjection(
                p.Id,
                p.Kind,
                p.Slug,
                p.EffectiveDate,
                p.PublishedAtUtc,
                p.Translations
                    .Select(t => new PublicTranslationProjection(
                        t.Locale, t.Title, t.ContentHtml, t.SeoTitle, t.SeoDescription))
                    .ToList()))
            .FirstOrDefaultAsync(cancellationToken);

        return page == null ? null : MapToPublicDetail(page, loc);
    }

    public async Task<PublicLegalPageDetailDto?> GetPublicByKindAsync(
        LegalPageKind kind,
        string locale,
        CancellationToken cancellationToken = default)
    {
        var loc = LocaleHelper.NormalizeLocale(locale);

        var page = await _context.LegalPages
            .AsNoTracking()
            .Where(p => p.Kind == kind && p.IsPublished)
            .OrderBy(p => p.FooterOrder)
            .ThenBy(p => p.Slug)
            .Select(p => new PublicProjection(
                p.Id,
                p.Kind,
                p.Slug,
                p.EffectiveDate,
                p.PublishedAtUtc,
                p.Translations
                    .Select(t => new PublicTranslationProjection(
                        t.Locale, t.Title, t.ContentHtml, t.SeoTitle, t.SeoDescription))
                    .ToList()))
            .FirstOrDefaultAsync(cancellationToken);

        return page == null ? null : MapToPublicDetail(page, loc);
    }

    public async Task<AdminLegalPageListResponseDto> GetAdminListAsync(
        CancellationToken cancellationToken = default)
    {
        var pages = await _context.LegalPages
            .AsNoTracking()
            .Include(p => p.Translations)
            .OrderBy(p => p.Kind == LegalPageKind.Custom ? 1 : 0)
            .ThenBy(p => p.FooterOrder)
            .ThenBy(p => p.Slug)
            .ToListAsync(cancellationToken);

        var items = pages.Select(p =>
        {
            var (arTr, _) = LocaleHelper.ResolveTranslationOrDefault(
                p.Translations,
                "ar",
                t => t.Locale,
                t => !string.IsNullOrWhiteSpace(t.Title));

            return new AdminLegalPageListItemDto
            {
                Id = p.Id,
                Kind = p.Kind,
                Slug = p.Slug,
                Title = arTr?.Title ?? p.Slug,
                IsPublished = p.IsPublished,
                HasBeenPublished = p.HasBeenPublished,
                PublishedAtUtc = p.PublishedAtUtc,
                EffectiveDate = p.EffectiveDate,
                ShowInFooter = p.ShowInFooter,
                FooterOrder = p.FooterOrder,
                LastModifiedBy = p.LastModifiedBy ?? p.CreatedBy,
                CreatedAtUtc = p.CreatedAtUtc,
                LastModifiedAtUtc = p.LastModifiedAtUtc,
                RowVersion = p.RowVersion,
                Completeness = BuildCompleteness(p.Translations)
            };
        }).ToList();

        var hasPublishedPrivacyOrKvkk = pages.Any(p =>
            p.IsPublished && (p.Kind == LegalPageKind.PrivacyPolicy || p.Kind == LegalPageKind.Kvkk));
        var isRegistrationEnabled = await IsWhatsAppRegistrationEnabledAsync(cancellationToken);

        return new AdminLegalPageListResponseDto
        {
            Items = items,
            IsWhatsAppRegistrationEnabled = isRegistrationEnabled,
            HasPublishedPrivacyOrKvkk = hasPublishedPrivacyOrKvkk
        };
    }

    public async Task<AdminLegalPageDetailDto?> GetAdminByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var page = await _context.LegalPages
            .AsNoTracking()
            .Include(p => p.Translations)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        return page == null ? null : MapToAdminDetail(page);
    }

    public async Task<PublicLegalPageDetailDto?> GetAdminPreviewAsync(
        Guid id,
        string locale,
        CancellationToken cancellationToken = default)
    {
        var loc = LocaleHelper.NormalizeLocale(locale);
        var page = await _context.LegalPages
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new PublicProjection(
                p.Id,
                p.Kind,
                p.Slug,
                p.EffectiveDate,
                p.PublishedAtUtc,
                p.Translations
                    .Select(t => new PublicTranslationProjection(
                        t.Locale, t.Title, t.ContentHtml, t.SeoTitle, t.SeoDescription))
                    .ToList()))
            .FirstOrDefaultAsync(cancellationToken);

        return page == null ? null : MapToPublicDetail(page, loc, allowDraftFallback: true);
    }

    public async Task<IReadOnlyList<AdminLegalPageRevisionDto>> GetRevisionsAsync(
        Guid pageId,
        string? locale,
        CancellationToken cancellationToken = default)
    {
        var pageExists = await _context.LegalPages
            .AsNoTracking()
            .AnyAsync(p => p.Id == pageId, cancellationToken);
        if (!pageExists)
        {
            throw new NotFoundException(LegalValidationMessages.NotFound());
        }

        var query = _context.LegalPageRevisions
            .AsNoTracking()
            .Where(r => r.LegalPageId == pageId);

        if (!string.IsNullOrWhiteSpace(locale))
        {
            var loc = LocaleHelper.NormalizeLocale(locale);
            query = query.Where(r => r.Locale == loc);
        }

        var items = await query
            .OrderByDescending(r => r.ChangedAtUtc)
            .ThenByDescending(r => r.Id)
            .Take(LegalPagesConstants.MaxRevisionsPerLocale * 3)
            .Select(r => new AdminLegalPageRevisionDto
            {
                Id = r.Id,
                Locale = r.Locale,
                TitleSnapshot = r.TitleSnapshot,
                ContentHtml = r.ContentHtml,
                ChangedBy = r.ChangedBy,
                ChangedAtUtc = r.ChangedAtUtc,
                ContentHash = r.ContentHash,
                Reason = r.Reason
            })
            .ToListAsync(cancellationToken);

        return items;
    }

    public async Task<AdminLegalPageDetailDto> CreateAsync(
        SaveLegalPageRequest request,
        bool canPublish,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        if (request.IsPublished && !canPublish)
        {
            throw new ForbiddenException(LegalValidationMessages.CannotPublishUnpublishedForbidden());
        }

        if (request.Kind != LegalPageKind.Custom)
        {
            var systemExists = await _context.LegalPages
                .AnyAsync(p => p.Kind == request.Kind, cancellationToken);
            if (systemExists)
            {
                throw new BusinessRuleException(
                    LegalValidationMessages.DuplicateSystemKind(),
                    new Dictionary<string, string[]> { { "kind", [LegalValidationMessages.DuplicateSystemKind()] } },
                    "DuplicateSystemKind");
            }
        }

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        var slugTaken = await _context.LegalPages
            .AnyAsync(p => p.Slug.ToLower() == normalizedSlug, cancellationToken);
        if (slugTaken)
        {
            throw new BusinessRuleException(
                LegalValidationMessages.SlugDuplicate(),
                new Dictionary<string, string[]> { { "slug", [LegalValidationMessages.SlugDuplicate()] } },
                "DuplicateSlug");
        }

        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var entity = new LegalPage
        {
            Id = Guid.NewGuid(),
            Kind = request.Kind,
            Slug = normalizedSlug,
            IsPublished = request.IsPublished,
            HasBeenPublished = request.IsPublished,
            PublishedAtUtc = request.IsPublished ? utcNow : null,
            EffectiveDate = request.EffectiveDate ?? (request.IsPublished ? DateOnly.FromDateTime(utcNow) : null),
            ShowInFooter = request.ShowInFooter,
            FooterOrder = request.FooterOrder,
            RowVersion = Guid.NewGuid().ToString("N"),
            CreatedAtUtc = utcNow,
            CreatedBy = adminEmail
        };

        ApplyTranslations(entity, request.Translations, isNew: true);
        if (entity.IsPublished)
        {
            ValidatePublishTranslations(entity.Translations);
        }

        _context.LegalPages.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        if (entity.IsPublished)
        {
            await CreateRevisionsAsync(entity, LegalPageRevisionReason.Published, adminEmail, utcNow, cancellationToken);
        }

        await _auditService.LogAsync(
            SecurityEventType.LegalPageCreated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Created LegalPage '{entity.Slug}' (Id={entity.Id}, Kind={entity.Kind}, Published={entity.IsPublished})",
            cancellationToken);

        return (await GetAdminByIdAsync(entity.Id, cancellationToken))!;
    }

    public async Task<AdminLegalPageDetailDto> UpdateAsync(
        Guid id,
        SaveLegalPageRequest request,
        string? ifMatchHeader,
        bool canPublish,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.LegalPages
            .Include(p => p.Translations)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(LegalValidationMessages.NotFound());

        if ((entity.IsPublished || request.IsPublished) && !canPublish)
        {
            throw new ForbiddenException(LegalValidationMessages.CannotPublishUnpublishedForbidden());
        }

        ValidateConcurrency(entity.RowVersion, ifMatchHeader, request.RowVersion);
        _context.Entry(entity).Property(p => p.RowVersion).OriginalValue = entity.RowVersion;

        if (request.Kind != entity.Kind)
        {
            throw new BusinessRuleException(
                LegalValidationMessages.KindImmutable(),
                new Dictionary<string, string[]> { { "kind", [LegalValidationMessages.KindImmutable()] } },
                "KindImmutable");
        }

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        if (!string.Equals(entity.Slug, normalizedSlug, StringComparison.OrdinalIgnoreCase))
        {
            if (entity.HasBeenPublished)
            {
                throw new BusinessRuleException(
                    LegalValidationMessages.SlugLockedAfterPublish(),
                    new Dictionary<string, string[]> { { "slug", [LegalValidationMessages.SlugLockedAfterPublish()] } },
                    "SlugLockedAfterPublish");
            }

            var slugTaken = await _context.LegalPages
                .AnyAsync(p => p.Id != id && p.Slug.ToLower() == normalizedSlug, cancellationToken);
            if (slugTaken)
            {
                throw new BusinessRuleException(
                    LegalValidationMessages.SlugDuplicate(),
                    new Dictionary<string, string[]> { { "slug", [LegalValidationMessages.SlugDuplicate()] } },
                    "DuplicateSlug");
            }

            entity.Slug = normalizedSlug;
        }

        var wasPublished = entity.IsPublished;
        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;

        if (wasPublished && !request.IsPublished)
        {
            await EnsurePrivacyUnpublishAllowedAsync(entity, confirm: false, cancellationToken);
        }

        entity.IsPublished = request.IsPublished;
        if (request.IsPublished)
        {
            entity.HasBeenPublished = true;
            entity.PublishedAtUtc ??= utcNow;
            entity.EffectiveDate = request.EffectiveDate ?? entity.EffectiveDate ?? DateOnly.FromDateTime(utcNow);
        }
        else
        {
            entity.EffectiveDate = request.EffectiveDate;
        }

        entity.ShowInFooter = request.ShowInFooter;
        entity.FooterOrder = request.FooterOrder;
        entity.RowVersion = Guid.NewGuid().ToString("N");
        entity.LastModifiedBy = adminEmail;
        entity.LastModifiedAtUtc = utcNow;

        ApplyTranslations(entity, request.Translations, isNew: false);
        if (entity.IsPublished)
        {
            ValidatePublishTranslations(entity.Translations);
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException(LegalValidationMessages.ConcurrencyConflict(), isPreconditionFailed: false);
        }

        if (!wasPublished && entity.IsPublished)
        {
            await CreateRevisionsAsync(entity, LegalPageRevisionReason.Published, adminEmail, utcNow, cancellationToken);
        }
        else if (wasPublished && !entity.IsPublished)
        {
            await CreateRevisionsAsync(entity, LegalPageRevisionReason.Unpublished, adminEmail, utcNow, cancellationToken);
        }
        else if (wasPublished && entity.IsPublished)
        {
            await CreateRevisionsAsync(entity, LegalPageRevisionReason.Saved, adminEmail, utcNow, cancellationToken);
        }

        var evt = !wasPublished && entity.IsPublished
            ? SecurityEventType.LegalPagePublished
            : wasPublished && !entity.IsPublished
                ? SecurityEventType.LegalPageUnpublished
                : SecurityEventType.LegalPageUpdated;

        await _auditService.LogAsync(
            evt,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Updated LegalPage '{entity.Slug}' (Id={entity.Id}, Published={entity.IsPublished})",
            cancellationToken);

        return (await GetAdminByIdAsync(entity.Id, cancellationToken))!;
    }

    public async Task<AdminLegalPageDetailDto> PublishAsync(
        Guid id,
        PublishLegalPageRequest? request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.LegalPages
            .Include(p => p.Translations)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(LegalValidationMessages.NotFound());

        ValidateConcurrency(entity.RowVersion, ifMatchHeader, request?.RowVersion);
        _context.Entry(entity).Property(p => p.RowVersion).OriginalValue = entity.RowVersion;

        ValidatePublishTranslations(entity.Translations);

        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        entity.IsPublished = true;
        entity.HasBeenPublished = true;
        entity.PublishedAtUtc ??= utcNow;
        entity.EffectiveDate = request?.EffectiveDate ?? entity.EffectiveDate ?? DateOnly.FromDateTime(utcNow);
        entity.RowVersion = Guid.NewGuid().ToString("N");
        entity.LastModifiedBy = adminEmail;
        entity.LastModifiedAtUtc = utcNow;

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException(LegalValidationMessages.ConcurrencyConflict(), isPreconditionFailed: false);
        }

        await CreateRevisionsAsync(entity, LegalPageRevisionReason.Published, adminEmail, utcNow, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.LegalPagePublished,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Published LegalPage '{entity.Slug}' (Id={entity.Id})",
            cancellationToken);

        return (await GetAdminByIdAsync(entity.Id, cancellationToken))!;
    }

    public async Task<AdminLegalPageDetailDto> UnpublishAsync(
        Guid id,
        UnpublishLegalPageRequest? request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.LegalPages
            .Include(p => p.Translations)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(LegalValidationMessages.NotFound());

        ValidateConcurrency(entity.RowVersion, ifMatchHeader, request?.RowVersion);
        _context.Entry(entity).Property(p => p.RowVersion).OriginalValue = entity.RowVersion;

        if (entity.IsPublished)
        {
            await EnsurePrivacyUnpublishAllowedAsync(entity, request?.Confirm ?? false, cancellationToken);
        }

        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        entity.IsPublished = false;
        entity.RowVersion = Guid.NewGuid().ToString("N");
        entity.LastModifiedBy = adminEmail;
        entity.LastModifiedAtUtc = utcNow;

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException(LegalValidationMessages.ConcurrencyConflict(), isPreconditionFailed: false);
        }

        await CreateRevisionsAsync(entity, LegalPageRevisionReason.Unpublished, adminEmail, utcNow, cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.LegalPageUnpublished,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Unpublished LegalPage '{entity.Slug}' (Id={entity.Id})",
            cancellationToken);

        return (await GetAdminByIdAsync(entity.Id, cancellationToken))!;
    }

    public async Task DeleteAsync(
        Guid id,
        bool canPublish,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.LegalPages
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(LegalValidationMessages.NotFound());

        if (entity.IsSystemKind)
        {
            throw new BusinessRuleException(
                LegalValidationMessages.SystemPageCannotDelete(),
                "SystemPageCannotDelete");
        }

        if (entity.IsPublished && !canPublish)
        {
            throw new ForbiddenException(LegalValidationMessages.CannotPublishUnpublishedForbidden());
        }

        var slug = entity.Slug;
        _context.LegalPages.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.LegalPageDeleted,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"Deleted LegalPage '{slug}' (Id={id})",
            cancellationToken);
    }

    private async Task EnsurePrivacyUnpublishAllowedAsync(
        LegalPage entity,
        bool confirm,
        CancellationToken cancellationToken)
    {
        if (confirm) return;
        if (entity.Kind != LegalPageKind.PrivacyPolicy && entity.Kind != LegalPageKind.Kvkk) return;

        var otherPrivacyExists = await _context.LegalPages
            .AsNoTracking()
            .AnyAsync(p => p.Id != entity.Id &&
                           p.IsPublished &&
                           (p.Kind == LegalPageKind.PrivacyPolicy || p.Kind == LegalPageKind.Kvkk),
                cancellationToken);
        if (otherPrivacyExists) return;

        if (await IsWhatsAppRegistrationEnabledAsync(cancellationToken))
        {
            throw new UnpublishConfirmationRequiredException(LegalValidationMessages.UnpublishPrivacyWarning());
        }
    }

    private async Task<bool> IsWhatsAppRegistrationEnabledAsync(CancellationToken cancellationToken)
    {
        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var utcToday = DateOnly.FromDateTime(utcNow);

        var siteWhatsApp = await _context.SiteSettings
            .AsNoTracking()
            .Select(s => s.WhatsAppNumber)
            .FirstOrDefaultAsync(cancellationToken);

        var candidates = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published && e.EndDate >= utcToday.AddDays(-1))
            .Select(e => new
            {
                e.StartDate,
                e.EndDate,
                e.TimeZoneId,
                e.RegistrationWhatsAppNumber
            })
            .ToListAsync(cancellationToken);

        foreach (var ev in candidates)
        {
            if (Exhibition.CalculateTemporalStatus(ev.StartDate, ev.EndDate, ev.TimeZoneId, utcNow) == TemporalStatus.Past)
            {
                continue;
            }

            if (!string.IsNullOrWhiteSpace(ev.RegistrationWhatsAppNumber) ||
                !string.IsNullOrWhiteSpace(siteWhatsApp))
            {
                return true;
            }
        }

        return false;
    }

    private void ValidatePublishTranslations(ICollection<LegalPageTranslation> translations)
    {
        var failures = new Dictionary<string, string[]>();

        void AddError(string key, string msg)
        {
            if (failures.TryGetValue(key, out var existing))
            {
                failures[key] = [.. existing, msg];
            }
            else
            {
                failures[key] = [msg];
            }
        }

        var arTr = translations.FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase));
        if (arTr == null)
        {
            AddError("translations[ar].title", LegalValidationMessages.TitleRequiredForLocale("ar"));
            AddError("translations[ar].contentHtml", LegalValidationMessages.ContentRequiredForPublish("ar"));
        }

        foreach (var loc in LegalPagesConstants.SupportedLocales)
        {
            var tr = translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            if (tr == null) continue;

            var prefix = $"translations[{loc}]";
            var title = (tr.Title ?? string.Empty).Trim();
            var sanitization = _sanitizer.SanitizeAndInspect(tr.ContentHtml);
            var isArabic = loc == "ar";
            var hasTitle = !string.IsNullOrWhiteSpace(title);
            var hasContent = !string.IsNullOrWhiteSpace(sanitization.PlainText) || sanitization.BecameEmptyAfterSanitization;

            if (!isArabic && !hasTitle && !hasContent) continue;

            if (!hasTitle)
            {
                AddError($"{prefix}.title", LegalValidationMessages.TitleRequiredForLocale(loc));
            }
            else
            {
                if (title.Length < LegalPagesConstants.MinTitleLength || title.Length > LegalPagesConstants.MaxTitleLength)
                {
                    AddError($"{prefix}.title", LegalValidationMessages.TitleLength());
                }
                if (title.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase))
                {
                    AddError($"{prefix}.title", LegalValidationMessages.TodoPlaceholderInTitle(loc));
                }
            }

            if (sanitization.BecameEmptyAfterSanitization)
            {
                AddError($"{prefix}.contentHtml", LegalValidationMessages.ContentEmptyAfterSanitization());
            }
            else if (string.IsNullOrWhiteSpace(sanitization.PlainText))
            {
                AddError($"{prefix}.contentHtml", LegalValidationMessages.ContentRequiredForPublish(loc));
            }
            else
            {
                if (sanitization.PlainText.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase) ||
                    (sanitization.SanitizedHtml ?? string.Empty).Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase))
                {
                    AddError($"{prefix}.contentHtml", LegalValidationMessages.TodoPlaceholderInContent(loc));
                }

                if (sanitization.PlainText.Length < LegalPagesConstants.MinPublishedTextLength)
                {
                    AddError($"{prefix}.contentHtml", LegalValidationMessages.ContentTooShortForPublish(loc));
                }
            }
        }

        if (failures.Count > 0)
        {
            throw new Booths.Application.Common.Exceptions.ValidationException(failures);
        }
    }

    private void ApplyTranslations(
        LegalPage entity,
        List<AdminLegalPageTranslationDto>? incoming,
        bool isNew)
    {
        foreach (var item in incoming ?? new List<AdminLegalPageTranslationDto>())
        {
            var loc = LocaleHelper.NormalizeLocale(item.Locale);
            var title = (item.Title ?? string.Empty).Trim();
            var sanitized = _sanitizer.SanitizeAndInspect(item.ContentHtml);
            var seoTitle = NormalizeOptional(item.SeoTitle);
            var seoDesc = NormalizeOptional(item.SeoDescription);

            var existing = entity.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Title = title;
                existing.ContentHtml = sanitized.SanitizedHtml;
                existing.SeoTitle = seoTitle;
                existing.SeoDescription = seoDesc;
            }
            else
            {
                var created = new LegalPageTranslation
                {
                    LegalPageId = entity.Id,
                    Locale = loc,
                    Title = title,
                    ContentHtml = sanitized.SanitizedHtml,
                    SeoTitle = seoTitle,
                    SeoDescription = seoDesc
                };
                entity.Translations.Add(created);
                if (!isNew)
                {
                    _context.LegalPageTranslations.Add(created);
                }
            }
        }
    }

    private async Task CreateRevisionsAsync(
        LegalPage page,
        LegalPageRevisionReason reason,
        string? changedBy,
        DateTime changedAtUtc,
        CancellationToken cancellationToken)
    {
        var added = false;

        foreach (var tr in page.Translations)
        {
            var contentHtml = tr.ContentHtml ?? string.Empty;
            var title = tr.Title ?? string.Empty;
            if (string.IsNullOrWhiteSpace(title) && string.IsNullOrWhiteSpace(contentHtml))
            {
                continue;
            }

            var hash = ComputeSha256($"{title}\n{contentHtml}");

            if (reason == LegalPageRevisionReason.Saved)
            {
                var latestHash = await _context.LegalPageRevisions
                    .AsNoTracking()
                    .Where(r => r.LegalPageId == page.Id && r.Locale == tr.Locale)
                    .OrderByDescending(r => r.ChangedAtUtc)
                    .ThenByDescending(r => r.Id)
                    .Select(r => r.ContentHash)
                    .FirstOrDefaultAsync(cancellationToken);

                if (string.Equals(latestHash, hash, StringComparison.Ordinal))
                {
                    continue;
                }
            }

            _context.LegalPageRevisions.Add(new LegalPageRevision
            {
                Id = Guid.NewGuid(),
                LegalPageId = page.Id,
                Locale = tr.Locale,
                TitleSnapshot = title,
                ContentHtml = contentHtml,
                ChangedBy = changedBy,
                ChangedAtUtc = changedAtUtc,
                ContentHash = hash,
                Reason = reason
            });
            added = true;
        }

        if (!added) return;

        await _context.SaveChangesAsync(cancellationToken);

        // Enforce 50-revision cap per page + locale
        foreach (var loc in LegalPagesConstants.SupportedLocales)
        {
            var excess = await _context.LegalPageRevisions
                .Where(r => r.LegalPageId == page.Id && r.Locale == loc)
                .OrderByDescending(r => r.ChangedAtUtc)
                .ThenByDescending(r => r.Id)
                .Skip(LegalPagesConstants.MaxRevisionsPerLocale)
                .ToListAsync(cancellationToken);

            if (excess.Count > 0)
            {
                _context.LegalPageRevisions.RemoveRange(excess);
            }
        }

        await _context.SaveChangesAsync(cancellationToken);
    }

    private AdminLegalPageDetailDto MapToAdminDetail(LegalPage page)
    {
        var completeness = BuildCompleteness(page.Translations);
        var blockingReasons = BuildPublishBlockingReasons(page.Translations);

        return new AdminLegalPageDetailDto
        {
            Id = page.Id,
            Kind = page.Kind,
            IsSystemKind = page.IsSystemKind,
            Slug = page.Slug,
            IsSlugLocked = page.HasBeenPublished,
            IsPublished = page.IsPublished,
            HasBeenPublished = page.HasBeenPublished,
            PublishedAtUtc = page.PublishedAtUtc,
            EffectiveDate = page.EffectiveDate,
            ShowInFooter = page.ShowInFooter,
            FooterOrder = page.FooterOrder,
            RowVersion = page.RowVersion,
            CreatedAtUtc = page.CreatedAtUtc,
            CreatedBy = page.CreatedBy,
            LastModifiedAtUtc = page.LastModifiedAtUtc,
            LastModifiedBy = page.LastModifiedBy,
            Translations = LegalPagesConstants.SupportedLocales.Select(loc =>
            {
                var tr = page.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                return new AdminLegalPageTranslationDto
                {
                    Locale = loc,
                    Title = tr?.Title ?? string.Empty,
                    ContentHtml = tr?.ContentHtml ?? string.Empty,
                    SeoTitle = tr?.SeoTitle,
                    SeoDescription = tr?.SeoDescription
                };
            }).ToList(),
            Completeness = completeness,
            PublishBlockingReasons = blockingReasons
        };
    }

    private IReadOnlyList<AdminLegalLocaleCompletenessDto> BuildCompleteness(
        ICollection<LegalPageTranslation> translations)
    {
        return LegalPagesConstants.SupportedLocales.Select(loc =>
        {
            var tr = translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            var title = (tr?.Title ?? string.Empty).Trim();
            var contentHtml = tr?.ContentHtml ?? string.Empty;
            var plainText = LegalPageHtmlSanitizer.ExtractPlainText(contentHtml);
            var hasTitle = !string.IsNullOrWhiteSpace(title);
            var hasContent = !string.IsNullOrWhiteSpace(plainText);
            var containsTodo = title.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase)
                || contentHtml.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase)
                || plainText.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase);

            var isReady = hasTitle
                && title.Length >= LegalPagesConstants.MinTitleLength
                && hasContent
                && plainText.Length >= LegalPagesConstants.MinPublishedTextLength
                && !containsTodo;

            return new AdminLegalLocaleCompletenessDto
            {
                Locale = loc,
                HasTitle = hasTitle,
                HasContent = hasContent,
                ContainsTodo = containsTodo,
                PlainTextLength = plainText.Length,
                IsReadyForPublish = isReady
            };
        }).ToList();
    }

    private IReadOnlyList<string> BuildPublishBlockingReasons(ICollection<LegalPageTranslation> translations)
    {
        var reasons = new List<string>();
        var validator = new SaveLegalPageRequestValidator(_sanitizer);
        var synthetic = new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "publish-check",
            IsPublished = true,
            Translations = LegalPagesConstants.SupportedLocales.Select(loc =>
            {
                var tr = translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                return new AdminLegalPageTranslationDto
                {
                    Locale = loc,
                    Title = tr?.Title ?? string.Empty,
                    ContentHtml = tr?.ContentHtml ?? string.Empty,
                    SeoTitle = tr?.SeoTitle,
                    SeoDescription = tr?.SeoDescription
                };
            }).ToList()
        };

        ValidationResult validation = validator.Validate(synthetic);
        foreach (var err in validation.Errors)
        {
            if (!string.IsNullOrWhiteSpace(err.ErrorMessage) && !reasons.Contains(err.ErrorMessage))
            {
                reasons.Add(err.ErrorMessage);
            }
        }

        return reasons;
    }

    private static PublicLegalPageDetailDto MapToPublicDetail(
        PublicProjection page,
        string requestedLocale,
        bool allowDraftFallback = false)
    {
        bool IsUsable(PublicTranslationProjection t) => allowDraftFallback
            ? !string.IsNullOrWhiteSpace(t.Title) || !string.IsNullOrWhiteSpace(t.ContentHtml)
            : HasPublishableContent(t.Title, t.ContentHtml);

        var availableLocales = LegalPagesConstants.SupportedLocales
            .Where(loc =>
            {
                var tr = page.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                return tr != null && IsUsable(tr);
            })
            .ToList();

        var (resolved, contentLocale) = LocaleHelper.ResolveTranslationOrDefault(
            page.Translations,
            requestedLocale,
            t => t.Locale,
            IsUsable);

        var isFallback = !contentLocale.Equals(requestedLocale, StringComparison.OrdinalIgnoreCase);

        return new PublicLegalPageDetailDto
        {
            Id = page.Id,
            Kind = page.Kind,
            Slug = page.Slug,
            Title = resolved?.Title ?? page.Slug,
            ContentHtml = resolved?.ContentHtml ?? string.Empty,
            SeoTitle = resolved?.SeoTitle ?? resolved?.Title,
            SeoDescription = resolved?.SeoDescription,
            EffectiveDate = page.EffectiveDate,
            PublishedAtUtc = page.PublishedAtUtc,
            ResolvedLocale = requestedLocale,
            ContentLocale = contentLocale,
            IsFallback = isFallback,
            AvailableLocales = availableLocales
        };
    }

    private static bool HasPublishableContent(string? title, string? contentHtml)
    {
        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(contentHtml)) return false;
        if (title.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase)) return false;
        if (contentHtml.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase)) return false;
        return true;
    }

    private static void ValidateConcurrency(
        string currentRowVersion,
        string? ifMatchHeader,
        string? bodyRowVersion)
    {
        var expected = !string.IsNullOrWhiteSpace(ifMatchHeader)
            ? ifMatchHeader.Trim().Trim('"')
            : bodyRowVersion?.Trim().Trim('"');

        if (string.IsNullOrWhiteSpace(expected) || string.Equals(expected, "*", StringComparison.Ordinal))
        {
            return;
        }

        if (!string.Equals(expected, currentRowVersion, StringComparison.Ordinal))
        {
            throw new ConcurrencyConflictException(
                LegalValidationMessages.ConcurrencyConflict(),
                isPreconditionFailed: false);
        }
    }

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string ComputeSha256(string input)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }

    private sealed record PublicTranslationProjection(
        string Locale,
        string Title,
        string? ContentHtml,
        string? SeoTitle,
        string? SeoDescription);

    private sealed record PublicProjection(
        Guid Id,
        LegalPageKind Kind,
        string Slug,
        DateOnly? EffectiveDate,
        DateTime? PublishedAtUtc,
        List<PublicTranslationProjection> Translations);
}
