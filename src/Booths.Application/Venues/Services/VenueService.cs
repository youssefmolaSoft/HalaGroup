using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Helpers;
using Booths.Application.Common.Models;
using Booths.Application.Venues.Dtos;
using Booths.Application.Venues.Interfaces;
using Booths.Domain.Entities;

namespace Booths.Application.Venues.Services;

public class VenueService : IVenueService
{
    private readonly IVenueRepository _repository;

    public VenueService(IVenueRepository repository)
    {
        _repository = repository;
    }

    public async Task<IReadOnlyList<VenueDto>> GetVenuesAsync(string? locale = null, CancellationToken cancellationToken = default)
    {
        var venues = await _repository.GetAllAsync(cancellationToken);
        return venues.Select(v => MapToDto(v, locale)).ToList();
    }

    public async Task<PagedResult<VenueDto>> GetPagedVenuesAsync(
        string? search = null,
        string? country = null,
        string? city = null,
        string? locale = null,
        int pageNumber = 1,
        int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, pageNumber);
        var safePageSize = Math.Clamp(pageSize, 1, 100);
        var (items, totalCount) = await _repository.GetPagedAsync(
            search,
            country,
            city,
            safePage,
            safePageSize,
            cancellationToken);

        var dtos = items.Select(v => MapToDto(v, locale)).ToList();
        return new PagedResult<VenueDto>(dtos, totalCount, safePage, safePageSize);
    }

    public async Task<VenueFilterOptionsDto> GetFilterOptionsAsync(
        string? locale = null,
        string? country = null,
        CancellationToken cancellationToken = default)
    {
        return await _repository.GetFilterOptionsAsync(locale, country, cancellationToken);
    }

    public async Task<VenueDto?> GetVenueByIdAsync(Guid id, string? locale = null, CancellationToken cancellationToken = default)
    {
        var venue = await _repository.GetByIdAsync(id, cancellationToken);
        return venue == null ? null : MapToDto(venue, locale);
    }

    public async Task<VenueDto> CreateVenueAsync(CreateVenueRequest request, CancellationToken cancellationToken = default)
    {
        if (request.Translations == null || !request.Translations.Any())
        {
            throw new ValidationException("At least one translation is required.");
        }

        var venue = new Venue
        {
            WebsiteUrl = request.WebsiteUrl,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            Translations = request.Translations.Select(t => new VenueTranslation
            {
                Locale = t.Locale.ToLowerInvariant(),
                Name = t.Name,
                Address = t.Address,
                City = t.City,
                Country = t.Country
            }).ToList()
        };

        await _repository.AddAsync(venue, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        return MapToDto(venue, null);
    }

    public async Task<VenueDto> UpdateVenueAsync(Guid id, UpdateVenueRequest request, CancellationToken cancellationToken = default)
    {
        var venue = await _repository.GetByIdAsync(id, cancellationToken);
        if (venue == null)
        {
            throw new NotFoundException(nameof(Venue), id);
        }

        venue.WebsiteUrl = request.WebsiteUrl;
        venue.Latitude = request.Latitude;
        venue.Longitude = request.Longitude;

        // Upsert translations
        var updatedLocales = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var t in request.Translations)
        {
            var locale = t.Locale.Trim().ToLowerInvariant();
            updatedLocales.Add(locale);

            var existing = venue.Translations.FirstOrDefault(x => x.Locale.Equals(locale, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Name = t.Name.Trim();
                existing.Address = t.Address.Trim();
                existing.City = t.City.Trim();
                existing.Country = t.Country.Trim();
            }
            else
            {
                venue.Translations.Add(new VenueTranslation
                {
                    VenueId = venue.Id,
                    Locale = locale,
                    Name = t.Name.Trim(),
                    Address = t.Address.Trim(),
                    City = t.City.Trim(),
                    Country = t.Country.Trim()
                });
            }
        }

        var toRemove = venue.Translations.Where(x => !updatedLocales.Contains(x.Locale)).ToList();
        foreach (var r in toRemove)
        {
            venue.Translations.Remove(r);
        }

        _repository.Update(venue);
        await _repository.SaveChangesAsync(cancellationToken);

        return MapToDto(venue, null);
    }

    public async Task DeleteVenueAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var venue = await _repository.GetByIdAsync(id, cancellationToken);
        if (venue == null)
        {
            throw new NotFoundException(nameof(Venue), id);
        }

        if (await _repository.IsLinkedToAnyEventAsync(id, cancellationToken))
        {
            throw new BusinessRuleException(
                "لا يمكن حذف المكان لأنه مرتبط بمعارض أو مؤتمرات.",
                "VenueLinkedToEvents");
        }

        _repository.Delete(venue);
        await _repository.SaveChangesAsync(cancellationToken);
    }

    private static VenueDto MapToDto(Venue venue, string? locale)
    {
        string name = string.Empty;
        string address = string.Empty;
        string city = string.Empty;
        string country = string.Empty;

        if (venue.Translations.Any())
        {
            var (resolved, _) = LocaleHelper.ResolveVenueTranslation(venue.Translations, locale);
            name = resolved.Name;
            address = resolved.Address;
            city = resolved.City;
            country = resolved.Country;
        }

        return new VenueDto(
            venue.Id,
            name,
            address,
            city,
            country,
            venue.WebsiteUrl,
            venue.Latitude,
            venue.Longitude,
            venue.Translations.Select(t => new VenueTranslationDto(t.Locale, t.Name, t.Address, t.City, t.Country)).ToList()
        );
    }
}
