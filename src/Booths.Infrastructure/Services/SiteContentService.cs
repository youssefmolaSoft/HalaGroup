using Booths.Application.SiteContent.Dtos;
using Booths.Application.SiteContent.Interfaces;
using Booths.Domain.Entities;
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

        var translation = hero.Translations.FirstOrDefault(t => t.Locale.Equals(normalizedLocale, StringComparison.OrdinalIgnoreCase))
                          ?? hero.Translations.FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
                          ?? hero.Translations.First();

        return new PublicHeroDto
        {
            Badge = translation.Badge,
            TitlePart1 = translation.TitlePart1,
            TitleHighlight = translation.TitleHighlight,
            TitlePart2 = translation.TitlePart2,
            Description = translation.Description,
            ResolvedLocale = translation.Locale
        };
    }

    public async Task<AdminHeroDto> GetAdminHeroAsync(CancellationToken cancellationToken = default)
    {
        var hero = await _context.SiteHeroSettings
            .Include(h => h.Translations)
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        if (hero == null)
        {
            return new AdminHeroDto
            {
                Id = Guid.Empty,
                Translations = GetDefaultTranslations()
            };
        }

        return MapToAdminDto(hero);
    }

    public async Task<AdminHeroDto> UpdateHeroAsync(UpdateHeroRequest request, string? adminUser, CancellationToken cancellationToken = default)
    {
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

        return MapToAdminDto(hero);
    }

    private static string NormalizeLocale(string? locale)
    {
        if (string.IsNullOrWhiteSpace(locale)) return "ar";
        var lower = locale.Trim().ToLowerInvariant();
        if (lower.StartsWith("en")) return "en";
        if (lower.StartsWith("tr")) return "tr";
        return "ar";
    }

    private static AdminHeroDto MapToAdminDto(SiteHeroSetting hero)
    {
        return new AdminHeroDto
        {
            Id = hero.Id,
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
                .ToList()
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
