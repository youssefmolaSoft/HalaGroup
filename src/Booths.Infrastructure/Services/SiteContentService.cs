using Booths.Application.Common.Exceptions;
using Booths.Application.SiteContent.Dtos;
using Booths.Application.SiteContent.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Services;

public class SiteContentService : ISiteContentService
{
    private readonly BoothsDbContext _context;

    public SiteContentService(BoothsDbContext context)
    {
        _context = context;
    }

    public async Task<PublicHeroDto> GetPublicHeroAsync(string locale, CancellationToken cancellationToken = default)
    {
        var normalizedLocale = NormalizeLocale(locale);

        var hero = await _context.SiteHeroSettings
            .Include(h => h.Translations)
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        if (hero == null || hero.Translations.Count == 0)
        {
            return GetDefaultPublicHero(normalizedLocale);
        }

        var (translation, resolvedLocale) = Booths.Application.Common.Helpers.LocaleHelper.ResolveTranslation(
            hero.Translations,
            normalizedLocale,
            t => t.Locale,
            "hero");

        return new PublicHeroDto
        {
            Badge = translation.Badge,
            TitlePart1 = translation.TitlePart1,
            TitleHighlight = translation.TitleHighlight,
            TitlePart2 = translation.TitlePart2,
            Description = translation.Description,
            ResolvedLocale = resolvedLocale
        };
    }

    public async Task<AdminHeroDto> GetAdminHeroAsync(CancellationToken cancellationToken = default)
    {
        var hero = await _context.SiteHeroSettings
            .Include(h => h.Translations)
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        var availableExhibitions = await LoadAvailableHeroExhibitionsAsync(cancellationToken);

        if (hero == null)
        {
            return new AdminHeroDto
            {
                Id = Guid.Empty,
                HeroExhibitionId = null,
                Translations = GetDefaultTranslations(),
                AvailableExhibitions = availableExhibitions
            };
        }

        return MapToAdminDto(hero, availableExhibitions);
    }

    public async Task<AdminHeroDto> UpdateHeroAsync(UpdateHeroRequest request, string? adminUser, CancellationToken cancellationToken = default)
    {
        if (request.HeroExhibitionId.HasValue)
        {
            var chosen = await _context.Exhibitions
                .AsNoTracking()
                .FirstOrDefaultAsync(e => e.Id == request.HeroExhibitionId.Value, cancellationToken);

            if (chosen == null ||
                chosen.Type != ExhibitionType.Exhibition ||
                chosen.Status != ExhibitionStatus.Published ||
                chosen.CalculateTemporalStatus() == TemporalStatus.Past)
            {
                throw new BusinessRuleException(
                    "المعرض المختار للهيرو يجب أن يكون معرضاً منشوراً وغير منتهٍ.",
                    "InvalidHeroExhibition");
            }
        }

        var hero = await _context.SiteHeroSettings
            .Include(h => h.Translations)
            .FirstOrDefaultAsync(cancellationToken);

        if (hero == null)
        {
            hero = new SiteHeroSetting
            {
                Id = Guid.NewGuid(),
                CreatedBy = adminUser,
                CreatedAtUtc = DateTime.UtcNow
            };
            _context.SiteHeroSettings.Add(hero);
        }

        hero.HeroExhibitionId = request.HeroExhibitionId;
        hero.LastModifiedBy = adminUser;
        hero.LastModifiedAtUtc = DateTime.UtcNow;

        foreach (var item in request.Translations)
        {
            var loc = NormalizeLocale(item.Locale);
            var existing = hero.Translations.FirstOrDefault(t => t.Locale.Equals(loc, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Badge = item.Badge.Trim();
                existing.TitlePart1 = item.TitlePart1.Trim();
                existing.TitleHighlight = item.TitleHighlight.Trim();
                existing.TitlePart2 = item.TitlePart2?.Trim() ?? string.Empty;
                existing.Description = item.Description.Trim();
            }
            else
            {
                hero.Translations.Add(new SiteHeroTranslation
                {
                    Id = Guid.NewGuid(),
                    SiteHeroSettingId = hero.Id,
                    Locale = loc,
                    Badge = item.Badge.Trim(),
                    TitlePart1 = item.TitlePart1.Trim(),
                    TitleHighlight = item.TitleHighlight.Trim(),
                    TitlePart2 = item.TitlePart2?.Trim() ?? string.Empty,
                    Description = item.Description.Trim()
                });
            }
        }

        await _context.SaveChangesAsync(cancellationToken);

        var availableExhibitions = await LoadAvailableHeroExhibitionsAsync(cancellationToken);
        return MapToAdminDto(hero, availableExhibitions);
    }

    private async Task<List<HeroExhibitionOptionDto>> LoadAvailableHeroExhibitionsAsync(CancellationToken cancellationToken)
    {
        var minPossibleEndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1));
        var candidates = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published
                     && e.Type == ExhibitionType.Exhibition
                     && e.EndDate >= minPossibleEndDate)
            .OrderBy(e => e.StartDate)
            .ThenBy(e => e.EndDate)
            .Include(e => e.Translations)
            .ToListAsync(cancellationToken);

        var options = new List<HeroExhibitionOptionDto>();
        foreach (var expo in candidates)
        {
            var temporalStatus = expo.CalculateTemporalStatus();
            if (temporalStatus == TemporalStatus.Past) continue;

            var arName = expo.Translations
                .FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))?.Name
                ?? Booths.Application.Common.Helpers.LocaleHelper.ResolveExhibitionTranslation(expo.Translations, "ar").Translation.Name;
            var enName = expo.Translations
                .FirstOrDefault(t => t.Locale.Equals("en", StringComparison.OrdinalIgnoreCase))?.Name;

            options.Add(new HeroExhibitionOptionDto
            {
                Id = expo.Id,
                NameAr = arName,
                NameEn = enName,
                StartDate = expo.StartDate,
                EndDate = expo.EndDate,
                TemporalStatus = (int)temporalStatus
            });
        }

        return options;
    }

    private static string NormalizeLocale(string? locale) =>
        Booths.Application.Common.Helpers.LocaleHelper.NormalizeLocale(locale);

    private static AdminHeroDto MapToAdminDto(SiteHeroSetting hero, List<HeroExhibitionOptionDto> availableExhibitions)
    {
        var activeHeroExhibitionId = hero.HeroExhibitionId.HasValue &&
            availableExhibitions.Any(e => e.Id == hero.HeroExhibitionId.Value)
                ? hero.HeroExhibitionId
                : null;

        return new AdminHeroDto
        {
            Id = hero.Id,
            HeroExhibitionId = activeHeroExhibitionId,
            LastModifiedAtUtc = hero.LastModifiedAtUtc ?? hero.CreatedAtUtc,
            LastModifiedBy = hero.LastModifiedBy ?? hero.CreatedBy,
            Translations = hero.Translations
                .OrderBy(t => t.Locale)
                .Select(t => new HeroTranslationDto
                {
                    Locale = t.Locale,
                    Badge = t.Badge,
                    TitlePart1 = t.TitlePart1,
                    TitleHighlight = t.TitleHighlight,
                    TitlePart2 = t.TitlePart2,
                    Description = t.Description
                })
                .ToList(),
            AvailableExhibitions = availableExhibitions
        };
    }

    private static List<HeroTranslationDto> GetDefaultTranslations() => new()
    {
        new HeroTranslationDto
        {
            Locale = "ar",
            Badge = "تنظيم المعارض والوفود التجارية • تركيا والمنطقة العربية",
            TitlePart1 = "بوابتك إلى أهم",
            TitleHighlight = "المعارض الدولية",
            TitlePart2 = "في تركيا",
            Description = "ننظّم مشاركتك من الفكرة حتى التنفيذ: حجز الجناح وتصميمه، دعوات الزوار، الوفود التجارية ولقاءات B2B مع المصنّعين والمورّدين الأتراك."
        },
        new HeroTranslationDto
        {
            Locale = "en",
            Badge = "Trade Exhibitions & Delegations • Turkey & Arab Region",
            TitlePart1 = "Your Gateway to Premier",
            TitleHighlight = "International Exhibitions",
            TitlePart2 = "in Turkey",
            Description = "We organize your participation from concept to execution: booth booking and custom design, visitor invitations, trade delegations, and B2B meetings with top Turkish manufacturers & suppliers."
        },
        new HeroTranslationDto
        {
            Locale = "tr",
            Badge = "Fuar ve Ticaret Heyetleri Organizasyonu • Türkiye ve Arap Bölgesi",
            TitlePart1 = "Türkiye'deki En Önemli",
            TitleHighlight = "Uluslararası Fuarlara",
            TitlePart2 = "Açılan Kapınız",
            Description = "Katılımınızı fikirden uygulamaya kadar yönetiyoruz: stand rezervasyonu ve özel tasarımı, ziyaretçi davetiyeleri, ticari heyetler ve Türk üreticilerle B2B görüşmeleri."
        }
    };

    private static PublicHeroDto GetDefaultPublicHero(string locale)
    {
        var match = GetDefaultTranslations().FirstOrDefault(t => t.Locale == locale)
                    ?? GetDefaultTranslations().First();
        return new PublicHeroDto
        {
            Badge = match.Badge,
            TitlePart1 = match.TitlePart1,
            TitleHighlight = match.TitleHighlight,
            TitlePart2 = match.TitlePart2,
            Description = match.Description,
            ResolvedLocale = match.Locale
        };
    }
}
