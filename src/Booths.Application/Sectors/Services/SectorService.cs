using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Helpers;
using Booths.Application.Common.Models;
using Booths.Application.Sectors.Dtos;
using Booths.Application.Sectors.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using FluentValidation;

namespace Booths.Application.Sectors.Services;

public class SectorService : ISectorService
{
    private readonly ISectorRepository _repository;
    private readonly IValidator<CreateSectorRequest> _createValidator;
    private readonly IValidator<UpdateSectorRequest> _updateValidator;

    public SectorService(
        ISectorRepository repository,
        IValidator<CreateSectorRequest> createValidator,
        IValidator<UpdateSectorRequest> updateValidator)
    {
        _repository = repository;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
    }

    public async Task<IReadOnlyList<SectorDto>> GetSectorsAsync(
        string? locale = null,
        ExhibitionType? type = null,
        bool onlyWithEvents = false,
        CancellationToken cancellationToken = default)
    {
        var sectors = await _repository.GetAllAsync(cancellationToken);
        Dictionary<Guid, int>? counts = null;
        if (type.HasValue)
        {
            counts = await _repository.GetPublishedEventCountsAsync(type.Value, cancellationToken);
        }

        var dtos = sectors.Select(s =>
        {
            var count = counts != null && counts.TryGetValue(s.Id, out var c) ? c : 0;
            return MapToDto(s, locale, count);
        });

        if (onlyWithEvents && type.HasValue)
        {
            dtos = dtos.Where(d => d.EventCount > 0);
        }

        return dtos.ToList();
    }

    public async Task<PagedResult<SectorDto>> GetPagedSectorsAsync(
        string? search = null,
        string? localeFilter = null,
        string? locale = null,
        int pageNumber = 1,
        int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, pageNumber);
        var safePageSize = Math.Clamp(pageSize, 1, 100);
        var (items, totalCount) = await _repository.GetPagedAsync(
            search,
            localeFilter,
            safePage,
            safePageSize,
            cancellationToken);

        var dtos = items.Select(s => MapToDto(s, locale)).ToList();
        return new PagedResult<SectorDto>(dtos, totalCount, safePage, safePageSize);
    }

    public async Task<SectorDto?> GetSectorByIdAsync(Guid id, string? locale = null, CancellationToken cancellationToken = default)
    {
        var sector = await _repository.GetByIdAsync(id, cancellationToken);
        return sector == null ? null : MapToDto(sector, locale);
    }

    public async Task<SectorDto> CreateSectorAsync(CreateSectorRequest request, CancellationToken cancellationToken = default)
    {
        var validationResult = await _createValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
            throw new BusinessRuleException("فشل التحقق من بيانات القطاع.", errors, "ValidationError");
        }

        foreach (var t in request.Translations!)
        {
            var locale = t.Locale!.Trim().ToLowerInvariant();
            var slug = t.Slug!.Trim().ToLowerInvariant();
            if (await _repository.SlugExistsAsync(locale, slug, null, cancellationToken))
            {
                throw new BusinessRuleException($"الرابط المختصر '{slug}' مستخدم بالفعل للغة '{locale}'.", "DuplicateSlug");
            }
        }

        var sector = new Sector
        {
            IconUrl = string.IsNullOrWhiteSpace(request.IconUrl) ? null : request.IconUrl.Trim(),
            Translations = request.Translations!.Select(t => new SectorTranslation
            {
                Locale = t.Locale!.Trim().ToLowerInvariant(),
                Name = t.Name!.Trim(),
                Slug = t.Slug!.Trim().ToLowerInvariant()
            }).ToList()
        };

        await _repository.AddAsync(sector, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        return MapToDto(sector, null);
    }

    public async Task<SectorDto> UpdateSectorAsync(Guid id, UpdateSectorRequest request, CancellationToken cancellationToken = default)
    {
        var validationResult = await _updateValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
            throw new BusinessRuleException("فشل التحقق من بيانات القطاع.", errors, "ValidationError");
        }

        var sector = await _repository.GetByIdAsync(id, cancellationToken);
        if (sector == null)
        {
            throw new NotFoundException(nameof(Sector), id);
        }

        foreach (var t in request.Translations!)
        {
            var locale = t.Locale!.Trim().ToLowerInvariant();
            var slug = t.Slug!.Trim().ToLowerInvariant();
            if (await _repository.SlugExistsAsync(locale, slug, id, cancellationToken))
            {
                throw new BusinessRuleException($"الرابط المختصر '{slug}' مستخدم بالفعل للغة '{locale}'.", "DuplicateSlug");
            }
        }

        sector.IconUrl = string.IsNullOrWhiteSpace(request.IconUrl) ? null : request.IconUrl.Trim();

        // Upsert translations
        var updatedLocales = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var t in request.Translations!)
        {
            var locale = t.Locale!.Trim().ToLowerInvariant();
            updatedLocales.Add(locale);

            var existing = sector.Translations.FirstOrDefault(x => x.Locale.Equals(locale, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Name = t.Name!.Trim();
                existing.Slug = t.Slug!.Trim().ToLowerInvariant();
            }
            else
            {
                var newTranslation = new SectorTranslation
                {
                    SectorId = sector.Id,
                    Locale = locale,
                    Name = t.Name!.Trim(),
                    Slug = t.Slug!.Trim().ToLowerInvariant()
                };
                sector.Translations.Add(newTranslation);
                _repository.AddTranslation(newTranslation);
            }
        }

        var toRemove = sector.Translations.Where(x => !updatedLocales.Contains(x.Locale)).ToList();
        foreach (var r in toRemove)
        {
            sector.Translations.Remove(r);
        }

        await _repository.SaveChangesAsync(cancellationToken);

        return MapToDto(sector, null);
    }

    public async Task DeleteSectorAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var sector = await _repository.GetByIdAsync(id, cancellationToken);
        if (sector == null)
        {
            throw new NotFoundException(nameof(Sector), id);
        }

        if (await _repository.IsLinkedToAnyEventAsync(id, cancellationToken))
        {
            throw new BusinessRuleException(
                "لا يمكن حذف القطاع لأنه مرتبط بمعارض أو مؤتمرات.",
                "SectorLinkedToEvents");
        }

        _repository.Delete(sector);
        await _repository.SaveChangesAsync(cancellationToken);
    }

    private static SectorDto MapToDto(Sector sector, string? locale, int eventCount = 0)
    {
        string name = string.Empty;
        string slug = string.Empty;

        if (sector.Translations.Any())
        {
            var (resolved, _) = LocaleHelper.ResolveSectorTranslation(sector.Translations, locale);
            name = resolved.Name;
            slug = resolved.Slug;
        }

        return new SectorDto(
            sector.Id,
            name,
            slug,
            sector.IconUrl,
            sector.Translations.Select(t => new SectorTranslationDto(t.Locale, t.Name, t.Slug)).ToList(),
            eventCount
        );
    }
}
