using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Helpers;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public class SiteSettingsService : ISiteSettingsService
{
    private readonly BoothsDbContext _context;
    private readonly ISecurityAuditService _auditService;

    public SiteSettingsService(BoothsDbContext context, ISecurityAuditService auditService)
    {
        _context = context;
        _auditService = auditService;
    }

    public async Task<PublicSiteSettingsDto> GetPublicAsync(string locale, CancellationToken cancellationToken = default)
    {
        var normalizedLocale = NormalizeLocale(locale);
        var settings = await LoadSingletonReadOnlyAsync(cancellationToken);

        if (settings == null)
        {
            return new PublicSiteSettingsDto { ResolvedLocale = normalizedLocale };
        }

        var (address, resolvedLocale) = ResolveAddress(settings.Translations, normalizedLocale);
        var whatsAppNote = ResolveTranslatedField(settings.Translations, normalizedLocale, t => t.WhatsAppNote);
        var homeSeoTitle = ResolveTranslatedField(settings.Translations, normalizedLocale, t => t.HomeSeoTitle);
        var homeSeoDescription = ResolveTranslatedField(settings.Translations, normalizedLocale, t => t.HomeSeoDescription);
        var ogTranslation = ResolveTranslationWithField(settings.Translations, normalizedLocale, t => t.HomeOgImageUrl);

        return new PublicSiteSettingsDto
        {
            ResolvedLocale = resolvedLocale,
            Phone = settings.Phone,
            Email = settings.Email,
            WhatsAppNumber = settings.WhatsAppNumber,
            WhatsAppNote = whatsAppNote,
            Address = address,
            HomeSeoTitle = homeSeoTitle,
            HomeSeoDescription = homeSeoDescription,
            HomeOgImageUrl = ogTranslation?.HomeOgImageUrl,
            HomeOgImageWidth = ogTranslation?.HomeOgImageWidth,
            HomeOgImageHeight = ogTranslation?.HomeOgImageHeight,
            LastModifiedAtUtc = settings.LastModifiedAtUtc ?? settings.CreatedAtUtc,
            SocialLinks = settings.SocialLinks
                .Where(l => l.IsActive && !string.IsNullOrWhiteSpace(l.Url))
                .OrderBy(l => l.DisplayOrder)
                .Select(l => new PublicSocialLinkDto
                {
                    Platform = l.Platform,
                    Url = l.Url
                })
                .ToList()
        };
    }

    public async Task<AdminSiteSettingsDto> GetAdminAsync(CancellationToken cancellationToken = default)
    {
        var settings = await LoadSingletonReadOnlyAsync(cancellationToken);
        if (settings == null)
        {
            return new AdminSiteSettingsDto
            {
                Id = Guid.Empty,
                RowVersion = "settings-v1",
                Translations = SiteSettingsConstants.SupportedLocales
                    .Select(l => new AdminSiteSettingsTranslationDto { Locale = l })
                    .ToList()
            };
        }

        return MapToAdminDto(settings);
    }

    public async Task<AdminSiteSettingsDto> UpdateAsync(
        UpdateSiteSettingsRequest request,
        string? ifMatchHeader,
        Guid? adminUserId,
        string? adminEmail,
        string ipAddress,
        string userAgent,
        CancellationToken cancellationToken = default)
    {
        var settings = await _context.SiteSettings
            .Include(s => s.Translations)
            .Include(s => s.SocialLinks)
            .AsSplitQuery()
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException("SiteSettings", "singleton");

        // Optimistic concurrency check
        var cleanIfMatch = string.IsNullOrWhiteSpace(ifMatchHeader)
            ? null
            : ifMatchHeader.Trim().Trim('"');
        var expectedVersion = cleanIfMatch ?? request.RowVersion?.Trim();

        if (!string.IsNullOrWhiteSpace(expectedVersion) &&
            !string.Equals(expectedVersion, settings.RowVersion, StringComparison.Ordinal))
        {
            throw new ConcurrencyConflictException(
                "قام شخص آخر بتعديل إعدادات الموقع. يرجى إعادة تحميل الصفحة.",
                isPreconditionFailed: cleanIfMatch != null);
        }

        _context.Entry(settings).Property(s => s.RowVersion).OriginalValue = settings.RowVersion;

        var nextPhone = PhoneHelper.NormalizeToE164(request.Phone);
        var nextEmail = NormalizeOptional(request.Email);
        var nextWhatsApp = PhoneHelper.NormalizeToDigitsOnly(request.WhatsAppNumber);

        var auditChanges = new List<string>();
        if (!string.Equals(settings.Phone, nextPhone, StringComparison.Ordinal))
        {
            auditChanges.Add($"Phone: '{settings.Phone ?? "null"}' -> '{nextPhone ?? "null"}'");
        }
        if (!string.Equals(settings.Email, nextEmail, StringComparison.Ordinal))
        {
            auditChanges.Add($"Email: '{settings.Email ?? "null"}' -> '{nextEmail ?? "null"}'");
        }
        if (!string.Equals(settings.WhatsAppNumber, nextWhatsApp, StringComparison.Ordinal))
        {
            auditChanges.Add($"WhatsAppNumber: '{settings.WhatsAppNumber ?? "null"}' -> '{nextWhatsApp ?? "null"}'");
        }

        settings.Phone = nextPhone;
        settings.Email = nextEmail;
        settings.WhatsAppNumber = nextWhatsApp;

        // Translations (Address & WhatsAppNote per locale)
        foreach (var item in request.Translations ?? new List<AdminSiteSettingsTranslationDto>())
        {
            var loc = NormalizeLocale(item.Locale);
            var nextAddress = NormalizeOptional(item.Address);
            var nextWhatsAppNote = NormalizeOptional(item.WhatsAppNote);
            var nextHomeSeoTitle = item.HomeSeoTitle != null ? NormalizeSingleLine(item.HomeSeoTitle) : null;
            var nextHomeSeoDesc = item.HomeSeoDescription != null ? NormalizeSingleLine(item.HomeSeoDescription) : null;
            var nextOgUrl = item.HomeOgImageUrl != null ? NormalizeOptional(item.HomeOgImageUrl) : null;
            var existing = settings.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));

            if (existing != null)
            {
                if (!string.Equals(existing.Address, nextAddress, StringComparison.Ordinal))
                {
                    auditChanges.Add($"Address.{loc}: '{existing.Address ?? "null"}' -> '{nextAddress ?? "null"}'");
                }
                if (!string.Equals(existing.WhatsAppNote, nextWhatsAppNote, StringComparison.Ordinal))
                {
                    auditChanges.Add($"WhatsAppNote.{loc}: '{existing.WhatsAppNote ?? "null"}' -> '{nextWhatsAppNote ?? "null"}'");
                }
                existing.Address = nextAddress;
                existing.WhatsAppNote = nextWhatsAppNote;

                if (item.HomeSeoTitle != null)
                {
                    if (!string.Equals(existing.HomeSeoTitle, nextHomeSeoTitle, StringComparison.Ordinal))
                        auditChanges.Add($"HomeSeoTitle.{loc} updated");
                    existing.HomeSeoTitle = nextHomeSeoTitle;
                }
                if (item.HomeSeoDescription != null)
                {
                    if (!string.Equals(existing.HomeSeoDescription, nextHomeSeoDesc, StringComparison.Ordinal))
                        auditChanges.Add($"HomeSeoDescription.{loc} updated");
                    existing.HomeSeoDescription = nextHomeSeoDesc;
                }
                if (item.HomeOgImageUrl != null)
                {
                    if (!string.Equals(existing.HomeOgImageUrl, nextOgUrl, StringComparison.Ordinal))
                        auditChanges.Add($"HomeOgImageUrl.{loc} updated");
                    existing.HomeOgImageUrl = nextOgUrl;
                    existing.HomeOgImageWidth = nextOgUrl != null ? item.HomeOgImageWidth : null;
                    existing.HomeOgImageHeight = nextOgUrl != null ? item.HomeOgImageHeight : null;
                }
            }
            else
            {
                if (nextAddress != null)
                {
                    auditChanges.Add($"Address.{loc}: 'null' -> '{nextAddress}'");
                }
                if (nextWhatsAppNote != null)
                {
                    auditChanges.Add($"WhatsAppNote.{loc}: 'null' -> '{nextWhatsAppNote}'");
                }
                settings.Translations.Add(new SiteSettingsTranslation
                {
                    SiteSettingsId = settings.Id,
                    Locale = loc,
                    Address = nextAddress,
                    WhatsAppNote = nextWhatsAppNote,
                    HomeSeoTitle = nextHomeSeoTitle,
                    HomeSeoDescription = nextHomeSeoDesc,
                    HomeOgImageUrl = nextOgUrl,
                    HomeOgImageWidth = nextOgUrl != null ? item.HomeOgImageWidth : null,
                    HomeOgImageHeight = nextOgUrl != null ? item.HomeOgImageHeight : null
                });
            }
        }

        // Social Links diff for audit & replacement
        var oldLinksSummary = string.Join(", ", settings.SocialLinks
            .OrderBy(l => l.DisplayOrder)
            .Select(l => $"{l.Platform}:{l.Url}(active={l.IsActive})"));

        var incomingLinks = request.SocialLinks ?? new List<AdminSocialLinkDto>();
        var newLinksSummary = string.Join(", ", incomingLinks
            .Select((l, idx) => $"{l.Platform}:{l.Url.Trim()}(active={l.IsActive},order={idx})"));

        if (!string.Equals(oldLinksSummary, newLinksSummary, StringComparison.Ordinal))
        {
            auditChanges.Add($"SocialLinks: [{oldLinksSummary}] -> [{newLinksSummary}]");
        }

        if (settings.SocialLinks.Any())
        {
            _context.SocialLinks.RemoveRange(settings.SocialLinks);
        }

        for (int i = 0; i < incomingLinks.Count; i++)
        {
            var linkReq = incomingLinks[i];
            _context.SocialLinks.Add(new SocialLink
            {
                SiteSettingsId = settings.Id,
                Platform = linkReq.Platform,
                Url = linkReq.Url.Trim(),
                DisplayOrder = i,
                IsActive = linkReq.IsActive
            });
        }

        settings.RowVersion = Guid.NewGuid().ToString("N");
        settings.LastModifiedBy = adminEmail;
        settings.LastModifiedAtUtc = DateTime.UtcNow;

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException();
        }

        var details = auditChanges.Count > 0
            ? $"Updated SiteSettings: {string.Join(" | ", auditChanges)}"
            : "Saved SiteSettings (no field diff)";

        await _auditService.LogAsync(
            SecurityEventType.SiteSettingsUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            details,
            cancellationToken);

        var reloaded = await LoadSingletonReadOnlyAsync(cancellationToken);
        return MapToAdminDto(reloaded!);
    }

    public async Task<string?> GetEffectiveWhatsAppNumberAsync(
        string? exhibitionWhatsAppOverride = null,
        CancellationToken cancellationToken = default)
    {
        if (!string.IsNullOrWhiteSpace(exhibitionWhatsAppOverride))
        {
            var trimmed = exhibitionWhatsAppOverride.Trim();
            // Accept both formatted international numbers (+90...) and already-normalized digits-only stored overrides (90...)
            if (PhoneHelper.IsValidInternationalPhone(trimmed))
            {
                return PhoneHelper.NormalizeToDigitsOnly(trimmed);
            }

            if (PhoneHelper.IsValidInternationalPhone("+" + trimmed))
            {
                return trimmed;
            }
        }

        return await _context.SiteSettings
            .AsNoTracking()
            .Select(s => s.WhatsAppNumber)
            .FirstOrDefaultAsync(cancellationToken);
    }

    private async Task<SiteSettings?> LoadSingletonReadOnlyAsync(CancellationToken cancellationToken)
    {
        return await _context.SiteSettings
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.Translations)
            .Include(s => s.SocialLinks.OrderBy(l => l.DisplayOrder))
            .FirstOrDefaultAsync(cancellationToken);
    }

    private static AdminSiteSettingsDto MapToAdminDto(SiteSettings settings)
    {
        return new AdminSiteSettingsDto
        {
            Id = settings.Id,
            Phone = settings.Phone,
            Email = settings.Email,
            WhatsAppNumber = settings.WhatsAppNumber,
            RowVersion = settings.RowVersion,
            LastModifiedAtUtc = settings.LastModifiedAtUtc,
            LastModifiedBy = settings.LastModifiedBy,
            Translations = SiteSettingsConstants.SupportedLocales.Select(loc =>
            {
                var existing = settings.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
                return new AdminSiteSettingsTranslationDto
                {
                    Locale = loc,
                    Address = existing?.Address,
                    WhatsAppNote = existing?.WhatsAppNote,
                    HomeSeoTitle = existing?.HomeSeoTitle,
                    HomeSeoDescription = existing?.HomeSeoDescription,
                    HomeOgImageUrl = existing?.HomeOgImageUrl,
                    HomeOgImageWidth = existing?.HomeOgImageWidth,
                    HomeOgImageHeight = existing?.HomeOgImageHeight
                };
            }).ToList(),
            SocialLinks = settings.SocialLinks
                .OrderBy(l => l.DisplayOrder)
                .Select(l => new AdminSocialLinkDto
                {
                    Id = l.Id,
                    Platform = l.Platform,
                    Url = l.Url,
                    DisplayOrder = l.DisplayOrder,
                    IsActive = l.IsActive
                })
                .ToList()
        };
    }

    private static (string? Address, string ResolvedLocale) ResolveAddress(
        IEnumerable<SiteSettingsTranslation> translations,
        string requestedLocale)
    {
        var list = translations.ToList();
        if (list.Count == 0)
        {
            return (null, requestedLocale);
        }

        var (matched, resolvedLocale) = Booths.Application.Common.Helpers.LocaleHelper.ResolveTranslationOrDefault(
            list,
            requestedLocale,
            t => t.Locale,
            t => !string.IsNullOrWhiteSpace(t.Address));

        return matched != null && !string.IsNullOrWhiteSpace(matched.Address)
            ? (matched.Address, resolvedLocale)
            : (null, requestedLocale);
    }

    private static string? ResolveTranslatedField(
        IEnumerable<SiteSettingsTranslation> translations,
        string requestedLocale,
        Func<SiteSettingsTranslation, string?> selector)
    {
        var (matched, _) = Booths.Application.Common.Helpers.LocaleHelper.ResolveTranslationOrDefault(
            translations,
            requestedLocale,
            t => t.Locale,
            t => !string.IsNullOrWhiteSpace(selector(t)));

        var val = matched != null ? selector(matched) : null;
        return !string.IsNullOrWhiteSpace(val) ? val : null;
    }

    private static SiteSettingsTranslation? ResolveTranslationWithField(
        IEnumerable<SiteSettingsTranslation> translations,
        string requestedLocale,
        Func<SiteSettingsTranslation, string?> selector)
    {
        var (matched, _) = Booths.Application.Common.Helpers.LocaleHelper.ResolveTranslationOrDefault(
            translations,
            requestedLocale,
            t => t.Locale,
            t => !string.IsNullOrWhiteSpace(selector(t)));

        return matched != null && !string.IsNullOrWhiteSpace(selector(matched)) ? matched : null;
    }

    private static string NormalizeLocale(string? locale) =>
        Booths.Application.Common.Helpers.LocaleHelper.NormalizeLocale(locale);

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string? NormalizeSingleLine(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        return System.Text.RegularExpressions.Regex.Replace(value.Trim(), @"\s+", " ");
    }
}
