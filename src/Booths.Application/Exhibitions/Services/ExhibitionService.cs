using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Helpers;
using Booths.Application.Common.Interfaces;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Dtos.Admin;
using Booths.Application.Exhibitions.Dtos.Public;
using Booths.Application.Exhibitions.Interfaces;
using Booths.Application.Exhibitions.Validators;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Application.VisitorServices.Dtos;
using Booths.Application.VisitorServices.Interfaces;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using FluentValidation;

namespace Booths.Application.Exhibitions.Services;

public class ExhibitionService : IExhibitionService
{
    private readonly IExhibitionRepository _repository;
    private readonly IVisitorServiceRepository _visitorServiceRepository;
    private readonly IValidator<CreateExhibitionRequest> _createValidator;
    private readonly IHtmlSanitizerService _htmlSanitizer;
    private readonly ISiteSettingsService _siteSettingsService;
    private readonly ISecurityAuditService _auditService;

    public ExhibitionService(
        IExhibitionRepository repository,
        IVisitorServiceRepository visitorServiceRepository,
        IValidator<CreateExhibitionRequest> createValidator,
        IHtmlSanitizerService htmlSanitizer,
        ISiteSettingsService siteSettingsService,
        ISecurityAuditService auditService)
    {
        _repository = repository;
        _visitorServiceRepository = visitorServiceRepository;
        _createValidator = createValidator;
        _htmlSanitizer = htmlSanitizer;
        _siteSettingsService = siteSettingsService;
        _auditService = auditService;
    }

    public async Task<PagedResult<ExhibitionListDto>> GetPublicExhibitionsAsync(
        ExhibitionFilterParams filters, 
        string locale, 
        CancellationToken cancellationToken = default)
    {
        var pagedEntities = await _repository.GetPublicPagedAsync(filters, cancellationToken);

        var dtos = pagedEntities.Items.Select(e => MapToListDto(e, locale)).ToList();

        return new PagedResult<ExhibitionListDto>(dtos, pagedEntities.TotalCount, pagedEntities.PageNumber, pagedEntities.PageSize);
    }

    public async Task<PublicExhibitionFiltersDto> GetPublicFiltersAsync(
        string locale,
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        var events = await _repository.GetPublishedForFiltersAsync(type, cancellationToken);

        var countryCounts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        var citiesByCountry = new Dictionary<string, HashSet<string>>(StringComparer.OrdinalIgnoreCase);
        var cityCounts = new Dictionary<string, (string City, string? Country, int Count)>(StringComparer.OrdinalIgnoreCase);
        var yearCounts = new Dictionary<int, int>();
        var sectorMap = new Dictionary<Guid, (string Name, string Slug, string? IconUrl, int Count)>();

        foreach (var e in events)
        {
            yearCounts[e.StartDate.Year] = yearCounts.GetValueOrDefault(e.StartDate.Year) + 1;

            if (e.Venue?.Translations != null && e.Venue.Translations.Any())
            {
                var venueTrans = LocaleHelper.ResolveVenueTranslation(e.Venue.Translations, locale).Translation;
                var country = venueTrans?.Country?.Trim();
                var city = venueTrans?.City?.Trim();

                if (!string.IsNullOrWhiteSpace(country))
                {
                    countryCounts[country] = countryCounts.GetValueOrDefault(country) + 1;
                    if (!citiesByCountry.TryGetValue(country, out var citySet))
                    {
                        citySet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                        citiesByCountry[country] = citySet;
                    }

                    if (!string.IsNullOrWhiteSpace(city))
                    {
                        citySet.Add(city);
                        var cityKey = $"{country}||{city}";
                        cityCounts[cityKey] = cityCounts.TryGetValue(cityKey, out var existingCity)
                            ? (existingCity.City, existingCity.Country, existingCity.Count + 1)
                            : (city, country, 1);
                    }
                }
                else if (!string.IsNullOrWhiteSpace(city))
                {
                    if (!citiesByCountry.TryGetValue(string.Empty, out var citySet))
                    {
                        citySet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                        citiesByCountry[string.Empty] = citySet;
                    }

                    citySet.Add(city);
                    var cityKey = $"||{city}";
                    cityCounts[cityKey] = cityCounts.TryGetValue(cityKey, out var existingCity)
                        ? (existingCity.City, existingCity.Country, existingCity.Count + 1)
                        : (city, null, 1);
                }
            }

            foreach (var es in e.ExhibitionSectors)
            {
                if (es.Sector?.Translations == null || !es.Sector.Translations.Any()) continue;
                var sTrans = LocaleHelper.ResolveSectorTranslation(es.Sector.Translations, locale).Translation;
                sectorMap[es.SectorId] = sectorMap.TryGetValue(es.SectorId, out var existingSector)
                    ? (existingSector.Name, existingSector.Slug, existingSector.IconUrl, existingSector.Count + 1)
                    : (sTrans.Name, sTrans.Slug, es.Sector.IconUrl, 1);
            }
        }

        return new PublicExhibitionFiltersDto
        {
            Countries = countryCounts.Where(kv => kv.Value > 0).Select(kv => kv.Key).OrderBy(c => c, StringComparer.OrdinalIgnoreCase).ToList(),
            CitiesByCountry = citiesByCountry.ToDictionary(
                kv => kv.Key,
                kv => kv.Value.OrderBy(c => c, StringComparer.OrdinalIgnoreCase).ToList()),
            Years = yearCounts.Where(kv => kv.Value > 0).Select(kv => kv.Key).OrderByDescending(y => y).ToList(),
            Sectors = sectorMap
                .Where(kv => kv.Value.Count > 0)
                .Select(kv => new FilterSectorOptionDto
                {
                    Id = kv.Key,
                    Name = kv.Value.Name,
                    Slug = kv.Value.Slug,
                    IconUrl = kv.Value.IconUrl,
                    Count = kv.Value.Count
                })
                .OrderBy(s => s.Name, StringComparer.OrdinalIgnoreCase)
                .ToList(),
            Cities = cityCounts.Values
                .Where(c => c.Count > 0)
                .Select(c => new FilterCityOptionDto
                {
                    City = c.City,
                    Country = c.Country,
                    Count = c.Count
                })
                .OrderBy(c => c.City, StringComparer.OrdinalIgnoreCase)
                .ToList(),
            CountryCounts = countryCounts.Where(kv => kv.Value > 0).ToDictionary(kv => kv.Key, kv => kv.Value, StringComparer.OrdinalIgnoreCase),
            YearCounts = yearCounts.Where(kv => kv.Value > 0).ToDictionary(kv => kv.Key, kv => kv.Value)
        };
    }

    public async Task<ExhibitionDetailDto?> GetPublicExhibitionBySlugAsync(
        string slug, 
        string locale, 
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        var exhibition = await _repository.GetPublicBySlugAsync(slug, type, cancellationToken);
        if (exhibition == null) return null;

        var registrationWhatsApp = await _siteSettingsService.GetEffectiveWhatsAppNumberAsync(
            exhibition.RegistrationWhatsAppNumber,
            cancellationToken);

        return MapToDetailDto(exhibition, locale, registrationWhatsApp);
    }

    public async Task<ExhibitionDetailDto?> GetFeaturedExhibitionAsync(
        string locale, 
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        var exhibition = await _repository.GetFeaturedAsync(type, cancellationToken);
        if (exhibition == null) return null;

        var registrationWhatsApp = await _siteSettingsService.GetEffectiveWhatsAppNumberAsync(
            exhibition.RegistrationWhatsAppNumber,
            cancellationToken);

        return MapToDetailDto(exhibition, locale, registrationWhatsApp);
    }

    public async Task<ExhibitionDetailDto?> GetHeroExhibitionAsync(
        string locale,
        CancellationToken cancellationToken = default)
    {
        var exhibition = await _repository.GetHeroAsync(cancellationToken);
        if (exhibition == null) return null;

        var registrationWhatsApp = await _siteSettingsService.GetEffectiveWhatsAppNumberAsync(
            exhibition.RegistrationWhatsAppNumber,
            cancellationToken);

        return MapToDetailDto(exhibition, locale, registrationWhatsApp);
    }

    public async Task<List<ExhibitionListDto>> GetUpcomingExhibitionsAsync(
        int count, 
        string locale, 
        ExhibitionType type = ExhibitionType.Exhibition,
        CancellationToken cancellationToken = default)
    {
        var safeCount = count switch
        {
            < 1 => 6,
            > 20 => 20,
            _ => count
        };

        var exhibitions = await _repository.GetUpcomingAsync(safeCount, type, cancellationToken);
        return exhibitions.Select(e => MapToListDto(e, locale)).ToList();
    }

    public async Task<List<ExhibitionSitemapItemDto>> GetPublishedSitemapItemsAsync(CancellationToken cancellationToken = default)
    {
        var exhibitions = await _repository.GetPublishedForSitemapAsync(cancellationToken);
        return exhibitions
            .Select(e => new ExhibitionSitemapItemDto
            {
                Type = e.Type,
                UpdatedAt = DateTime.SpecifyKind(e.LastModifiedAtUtc ?? e.CreatedAtUtc, DateTimeKind.Utc),
                Alternates = BuildAlternates(e.Translations)
            })
            .Where(item => item.Alternates.Count > 0)
            .ToList();
    }

    public async Task<PagedResult<AdminExhibitionListDto>> GetAdminExhibitionsAsync(
        AdminExhibitionFilterParams filters, 
        string? locale = null,
        CancellationToken cancellationToken = default)
    {
        var pagedEntities = await _repository.GetAdminPagedAsync(filters, cancellationToken);

        var dtos = pagedEntities.Items.Select(e =>
        {
            var defaultTrans = e.Translations.Any()
                ? LocaleHelper.ResolveExhibitionTranslation(e.Translations, locale).Translation
                : null;

            var venueTrans = e.Venue?.Translations != null && e.Venue.Translations.Any()
                ? LocaleHelper.ResolveVenueTranslation(e.Venue.Translations, locale).Translation
                : null;

            return new AdminExhibitionListDto
            {
                Id = e.Id,
                Type = e.Type,
                DefaultName = defaultTrans?.Name ?? "Unnamed",
                StartDate = e.StartDate,
                EndDate = e.EndDate,
                TimeZoneId = e.TimeZoneId,
                Status = e.Status,
                IsFeatured = e.IsFeatured,
                EditionYear = e.StartDate.Year,
                VenueName = venueTrans?.Name ?? "No Venue",
                VenueCity = venueTrans?.City ?? string.Empty,
                VenueCountry = venueTrans?.Country ?? string.Empty,
                Locales = e.Translations.Select(t => t.Locale).ToList(),
                CreatedAtUtc = e.CreatedAtUtc
            };
        }).ToList();

        return new PagedResult<AdminExhibitionListDto>(dtos, pagedEntities.TotalCount, pagedEntities.PageNumber, pagedEntities.PageSize);
    }

    public async Task<AdminExhibitionDetailDto?> GetAdminExhibitionByIdAsync(
        Guid id, 
        CancellationToken cancellationToken = default)
    {
        var exhibition = await _repository.GetByIdWithDetailsAsync(id, cancellationToken);
        if (exhibition == null) return null;

        return new AdminExhibitionDetailDto
        {
            Id = exhibition.Id,
            Type = exhibition.Type,
            StartDate = exhibition.StartDate,
            EndDate = exhibition.EndDate,
            TimeZoneId = exhibition.TimeZoneId,
            OpeningHours = exhibition.OpeningHours,
            EditionYear = exhibition.StartDate.Year,
            EditionNumber = exhibition.EditionNumber,
            Status = exhibition.Status,
            IsFeatured = exhibition.IsFeatured,
            VenueId = exhibition.VenueId,
            SectorIds = exhibition.ExhibitionSectors.Select(es => es.SectorId).ToList(),
            VisitorServiceIds = exhibition.ExhibitionVisitorServices.Select(ev => ev.VisitorServiceId).ToList(),
            CoverImageUrl = exhibition.CoverImageUrl,
            Gallery = exhibition.Gallery,
            BrochureUrl = exhibition.BrochureUrl,
            OfficialWebsiteUrl = exhibition.OfficialWebsiteUrl,
            OrganizerName = exhibition.OrganizerName,
            ContactPersonName = exhibition.ContactPersonName,
            ContactPhone = exhibition.ContactPhone,
            RegistrationWhatsAppNumber = exhibition.RegistrationWhatsAppNumber,
            CreatedAtUtc = exhibition.CreatedAtUtc,
            LastModifiedAtUtc = exhibition.LastModifiedAtUtc,
            Translations = exhibition.Translations.Select(t => new AdminExhibitionTranslationDto
            {
                Locale = t.Locale,
                Name = t.Name,
                Slug = t.Slug,
                ShortDescription = t.ShortDescription,
                Description = t.Description,
                SeoTitle = t.SeoTitle,
                SeoDescription = t.SeoDescription
            }).ToList()
        };
    }

    public async Task<Guid> CreateExhibitionAsync(
        CreateExhibitionRequest request,
        Guid? adminUserId = null,
        string? adminEmail = null,
        string ipAddress = "system",
        string userAgent = "system",
        CancellationToken cancellationToken = default)
    {
        // Auto-generate or normalize slugs to lowercase before validation & uniqueness checks
        NormalizeTranslationSlugs(request.Translations);

        var validationResult = await _createValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
            throw new BusinessRuleException("Validation failed for creating exhibition.", errors, "ValidationError");
        }

        // Validate slug uniqueness
        foreach (var trans in request.Translations)
        {
            var exists = await _repository.SlugExistsAsync(trans.Locale, trans.Slug, null, cancellationToken);
            if (exists)
            {
                throw new BusinessRuleException($"Slug '{trans.Slug}' already exists for locale '{trans.Locale}'.", "DuplicateSlug");
            }
        }

        // Validate visitor service IDs exist and are active
        var validVisitorServiceIds = await ValidateVisitorServiceIdsAsync(request.VisitorServiceIds, null, cancellationToken);

        var eventType = Enum.IsDefined(request.Type) ? request.Type : ExhibitionType.Exhibition;
        var exhibition = new Exhibition
        {
            Type = eventType,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            TimeZoneId = request.TimeZoneId,
            OpeningHours = request.OpeningHours,
            EditionNumber = request.EditionNumber,
            Status = ExhibitionStatus.Draft, // Created as Draft by default
            IsFeatured = request.IsFeatured,
            VenueId = request.VenueId,
            CoverImageUrl = request.CoverImageUrl,
            Gallery = request.Gallery ?? new List<string>(),
            BrochureUrl = request.BrochureUrl,
            OfficialWebsiteUrl = request.OfficialWebsiteUrl,
            OrganizerName = request.OrganizerName,
            ContactPersonName = string.IsNullOrWhiteSpace(request.ContactPersonName) ? null : request.ContactPersonName.Trim(),
            ContactPhone = PhoneHelper.NormalizeToE164(request.ContactPhone),
            RegistrationWhatsAppNumber = PhoneHelper.NormalizeToDigitsOnly(request.RegistrationWhatsAppNumber),
            Translations = request.Translations.Select(t => new ExhibitionTranslation
            {
                Locale = t.Locale.Trim().ToLowerInvariant(),
                Name = t.Name.Trim(),
                Slug = t.Slug.Trim().ToLowerInvariant(),
                ShortDescription = t.ShortDescription,
                Description = _htmlSanitizer.Sanitize(t.Description),
                SeoTitle = t.SeoTitle,
                SeoDescription = t.SeoDescription
            }).ToList(),
            ExhibitionSectors = request.SectorIds?.Select(sectorId => new ExhibitionSector
            {
                SectorId = sectorId
            }).ToList() ?? new List<ExhibitionSector>(),
            ExhibitionVisitorServices = validVisitorServiceIds.Select(serviceId => new ExhibitionVisitorService
            {
                VisitorServiceId = serviceId
            }).ToList()
        };

        await _repository.AddAsync(exhibition, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ExhibitionCreated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"[{exhibition.Type}] Created '{exhibition.Id}' (Featured={exhibition.IsFeatured})",
            cancellationToken);

        if (!string.IsNullOrWhiteSpace(exhibition.RegistrationWhatsAppNumber))
        {
            await _auditService.LogAsync(
                SecurityEventType.ExhibitionRegistrationWhatsAppUpdated,
                adminUserId,
                adminEmail,
                ipAddress,
                userAgent,
                $"[{exhibition.Type}] Created '{exhibition.Id}' with RegistrationWhatsAppNumber: 'null' -> '{exhibition.RegistrationWhatsAppNumber}'",
                cancellationToken);
        }

        return exhibition.Id;
    }

    public async Task<ExhibitionType> UpdateExhibitionAsync(
        Guid id, 
        UpdateExhibitionRequest request,
        Guid? adminUserId = null,
        string? adminEmail = null,
        string ipAddress = "system",
        string userAgent = "system",
        CancellationToken cancellationToken = default)
    {
        // Auto-generate or normalize slugs to lowercase before validation & uniqueness checks
        NormalizeTranslationSlugs(request.Translations);

        var validationResult = await _createValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
            throw new BusinessRuleException("Validation failed for updating exhibition.", errors, "ValidationError");
        }

        var exhibition = await _repository.GetByIdWithDetailsAsync(id, cancellationToken);
        if (exhibition == null)
        {
            throw new NotFoundException(nameof(Exhibition), id);
        }

        if (request.Type.HasValue && (!Enum.IsDefined(request.Type.Value) || request.Type.Value != exhibition.Type))
        {
            throw new BusinessRuleException(
                "لا يمكن تغيير نوع الفعالية (معرض / مؤتمر) بعد الإنشاء.",
                "EventTypeImmutable");
        }

        // Validate slug uniqueness against other exhibitions
        foreach (var trans in request.Translations)
        {
            var exists = await _repository.SlugExistsAsync(trans.Locale, trans.Slug, id, cancellationToken);
            if (exists)
            {
                throw new BusinessRuleException($"Slug '{trans.Slug}' already exists for locale '{trans.Locale}'.", "DuplicateSlug");
            }
        }

        // Update core scalar properties
        exhibition.StartDate = request.StartDate;
        exhibition.EndDate = request.EndDate;
        exhibition.TimeZoneId = request.TimeZoneId;
        exhibition.OpeningHours = request.OpeningHours;
        exhibition.EditionNumber = request.EditionNumber;
        exhibition.IsFeatured = request.IsFeatured;
        exhibition.VenueId = request.VenueId;
        exhibition.CoverImageUrl = request.CoverImageUrl;
        exhibition.Gallery = request.Gallery ?? new List<string>();
        exhibition.BrochureUrl = request.BrochureUrl;
        exhibition.OfficialWebsiteUrl = request.OfficialWebsiteUrl;
        exhibition.OrganizerName = request.OrganizerName;
        var previousRegistrationWhatsApp = exhibition.RegistrationWhatsAppNumber;
        exhibition.ContactPersonName = string.IsNullOrWhiteSpace(request.ContactPersonName) ? null : request.ContactPersonName.Trim();
        exhibition.ContactPhone = PhoneHelper.NormalizeToE164(request.ContactPhone);
        exhibition.RegistrationWhatsAppNumber = PhoneHelper.NormalizeToDigitsOnly(request.RegistrationWhatsAppNumber);

        // Upsert translations
        var updatedLocales = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var reqTrans in request.Translations)
        {
            var normalizedLocale = reqTrans.Locale.Trim().ToLowerInvariant();
            updatedLocales.Add(normalizedLocale);

            var existingTrans = exhibition.Translations.FirstOrDefault(t => t.Locale.Equals(normalizedLocale, StringComparison.OrdinalIgnoreCase));
            if (existingTrans != null)
            {
                existingTrans.Name = reqTrans.Name.Trim();
                existingTrans.Slug = reqTrans.Slug.Trim().ToLowerInvariant();
                existingTrans.ShortDescription = reqTrans.ShortDescription;
                existingTrans.Description = _htmlSanitizer.Sanitize(reqTrans.Description);
                existingTrans.SeoTitle = reqTrans.SeoTitle;
                existingTrans.SeoDescription = reqTrans.SeoDescription;
            }
            else
            {
                var newTranslation = new ExhibitionTranslation
                {
                    ExhibitionId = exhibition.Id,
                    Locale = normalizedLocale,
                    Name = reqTrans.Name.Trim(),
                    Slug = reqTrans.Slug.Trim().ToLowerInvariant(),
                    ShortDescription = reqTrans.ShortDescription,
                    Description = _htmlSanitizer.Sanitize(reqTrans.Description),
                    SeoTitle = reqTrans.SeoTitle,
                    SeoDescription = reqTrans.SeoDescription
                };
                exhibition.Translations.Add(newTranslation);
                _repository.AddTranslation(newTranslation);
            }
        }

        // Remove any translations not in request
        var toRemoveTranslations = exhibition.Translations.Where(t => !updatedLocales.Contains(t.Locale)).ToList();
        foreach (var rem in toRemoveTranslations)
        {
            exhibition.Translations.Remove(rem);
        }

        // Update Sectors
        exhibition.ExhibitionSectors.Clear();
        if (request.SectorIds != null)
        {
            foreach (var sectorId in request.SectorIds)
            {
                exhibition.ExhibitionSectors.Add(new ExhibitionSector
                {
                    ExhibitionId = exhibition.Id,
                    SectorId = sectorId
                });
            }
        }

        // Validate and update Visitor Services (keep existing links even if deactivated, require new ones to be active)
        var existingServiceIds = exhibition.ExhibitionVisitorServices.Select(ev => ev.VisitorServiceId).ToHashSet();
        var validVisitorServiceIds = await ValidateVisitorServiceIdsAsync(request.VisitorServiceIds, existingServiceIds, cancellationToken);

        exhibition.ExhibitionVisitorServices.Clear();
        foreach (var serviceId in validVisitorServiceIds)
        {
            exhibition.ExhibitionVisitorServices.Add(new ExhibitionVisitorService
            {
                ExhibitionId = exhibition.Id,
                VisitorServiceId = serviceId
            });
        }

        _repository.Update(exhibition);
        await _repository.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ExhibitionUpdated,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"[{exhibition.Type}] Updated '{exhibition.Id}' (Status={exhibition.Status}, Featured={exhibition.IsFeatured})",
            cancellationToken);

        if (!string.Equals(previousRegistrationWhatsApp, exhibition.RegistrationWhatsAppNumber, StringComparison.Ordinal))
        {
            await _auditService.LogAsync(
                SecurityEventType.ExhibitionRegistrationWhatsAppUpdated,
                adminUserId,
                adminEmail,
                ipAddress,
                userAgent,
                $"[{exhibition.Type}] Updated '{exhibition.Id}' RegistrationWhatsAppNumber: '{previousRegistrationWhatsApp ?? "null"}' -> '{exhibition.RegistrationWhatsAppNumber ?? "null"}'",
                cancellationToken);
        }

        return exhibition.Type;
    }

    public async Task<ExhibitionType> DeleteExhibitionAsync(
        Guid id,
        Guid? adminUserId = null,
        string? adminEmail = null,
        string ipAddress = "system",
        string userAgent = "system",
        CancellationToken cancellationToken = default)
    {
        var exhibition = await _repository.GetByIdWithDetailsAsync(id, cancellationToken);
        if (exhibition == null)
        {
            throw new NotFoundException(nameof(Exhibition), id);
        }

        var eventType = exhibition.Type;
        _repository.Delete(exhibition);
        await _repository.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ExhibitionDeleted,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"[{eventType}] Deleted '{id}'",
            cancellationToken);

        return eventType;
    }

    public async Task<ExhibitionType> PublishExhibitionAsync(
        Guid id,
        Guid? adminUserId = null,
        string? adminEmail = null,
        string ipAddress = "system",
        string userAgent = "system",
        CancellationToken cancellationToken = default)
    {
        var exhibition = await _repository.GetByIdWithDetailsAsync(id, cancellationToken);
        if (exhibition == null)
        {
            throw new NotFoundException(nameof(Exhibition), id);
        }

        // Enforce Publishing Business Rule: Arabic Name and ShortDescription required (EN/TR optional)
        var isValidForPublishing = PublishExhibitionValidator.HaveArabicPublishingRequirements(exhibition.Translations);
        if (!isValidForPublishing)
        {
            throw new BusinessRuleException(
                "لا يمكن نشر الفعالية. يتطلب النشر وجود الترجمة العربية ('ar') مع اسم ووصف مختصر صالحين.",
                "PublishingRequirementFailed");
        }

        exhibition.Status = ExhibitionStatus.Published;
        _repository.Update(exhibition);
        await _repository.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ExhibitionPublished,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"[{exhibition.Type}] Published '{exhibition.Id}'",
            cancellationToken);

        return exhibition.Type;
    }

    public async Task<ExhibitionType> ArchiveExhibitionAsync(
        Guid id,
        Guid? adminUserId = null,
        string? adminEmail = null,
        string ipAddress = "system",
        string userAgent = "system",
        CancellationToken cancellationToken = default)
    {
        var exhibition = await _repository.GetByIdWithDetailsAsync(id, cancellationToken);
        if (exhibition == null)
        {
            throw new NotFoundException(nameof(Exhibition), id);
        }

        exhibition.Status = ExhibitionStatus.Archived;
        _repository.Update(exhibition);
        await _repository.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(
            SecurityEventType.ExhibitionArchived,
            adminUserId,
            adminEmail,
            ipAddress,
            userAgent,
            $"[{exhibition.Type}] Archived '{exhibition.Id}'",
            cancellationToken);

        return exhibition.Type;
    }

    private static ExhibitionListDto MapToListDto(Exhibition e, string requestedLocale)
    {
        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(e.Translations, requestedLocale);
        var venueTrans = e.Venue?.Translations != null && e.Venue.Translations.Any()
            ? LocaleHelper.ResolveVenueTranslation(e.Venue.Translations, requestedLocale).Translation
            : null;

        var sectors = e.ExhibitionSectors
            .Where(es => es.Sector != null && es.Sector.Translations.Any())
            .Select(es =>
            {
                var sTrans = LocaleHelper.ResolveSectorTranslation(es.Sector.Translations, requestedLocale).Translation;
                return new SectorBriefDto
                {
                    Id = es.SectorId,
                    Name = sTrans.Name,
                    Slug = sTrans.Slug,
                    IconUrl = es.Sector.IconUrl
                };
            }).ToList();

        return new ExhibitionListDto
        {
            Id = e.Id,
            Type = e.Type,
            Name = trans.Name,
            Slug = trans.Slug,
            ShortDescription = trans.ShortDescription,
            ResolvedLocale = resolvedLocale,
            StartDate = e.StartDate,
            EndDate = e.EndDate,
            TimeZoneId = e.TimeZoneId,
            TemporalStatus = e.CalculateTemporalStatus(),
            EditionYear = e.StartDate.Year,
            EditionNumber = e.EditionNumber,
            IsFeatured = e.IsFeatured,
            CoverImageUrl = e.CoverImageUrl,
            OrganizerName = e.OrganizerName,
            VenueId = e.VenueId,
            VenueName = venueTrans?.Name ?? "N/A",
            City = venueTrans?.City ?? "N/A",
            Country = venueTrans?.Country ?? "N/A",
            Sectors = sectors
        };
    }

    private static ExhibitionDetailDto MapToDetailDto(
        Exhibition e,
        string requestedLocale,
        string? resolvedRegistrationWhatsApp)
    {
        var (trans, resolvedLocale) = LocaleHelper.ResolveExhibitionTranslation(e.Translations, requestedLocale);
        var venueTrans = e.Venue?.Translations != null && e.Venue.Translations.Any()
            ? LocaleHelper.ResolveVenueTranslation(e.Venue.Translations, requestedLocale).Translation
            : null;

        var sectors = e.ExhibitionSectors
            .Where(es => es.Sector != null && es.Sector.Translations.Any())
            .Select(es =>
            {
                var sTrans = LocaleHelper.ResolveSectorTranslation(es.Sector.Translations, requestedLocale).Translation;
                return new SectorBriefDto
                {
                    Id = es.SectorId,
                    Name = sTrans.Name,
                    Slug = sTrans.Slug,
                    IconUrl = es.Sector.IconUrl
                };
            }).ToList();

        var visitorServices = e.ExhibitionVisitorServices
            .Where(ev => ev.VisitorService != null && ev.VisitorService.IsActive && ev.VisitorService.Translations.Any())
            .Select(ev =>
            {
                var vsTrans = LocaleHelper.ResolveVisitorServiceTranslation(ev.VisitorService.Translations, requestedLocale).Translation;
                return new
                {
                    ev.VisitorService.DisplayOrder,
                    Dto = new VisitorServiceBriefDto
                    {
                        Id = ev.VisitorServiceId,
                        Name = vsTrans.Name,
                        Slug = ev.VisitorService.Slug,
                        Description = vsTrans.Description,
                        IconUrl = ev.VisitorService.IconUrl
                    }
                };
            })
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.Dto.Name, StringComparer.OrdinalIgnoreCase)
            .Select(x => x.Dto)
            .ToList();

        return new ExhibitionDetailDto
        {
            Id = e.Id,
            Type = e.Type,
            Name = trans.Name,
            Slug = trans.Slug,
            ShortDescription = trans.ShortDescription,
            Description = trans.Description,
            SeoTitle = trans.SeoTitle,
            SeoDescription = trans.SeoDescription,
            ResolvedLocale = resolvedLocale,
            StartDate = e.StartDate,
            EndDate = e.EndDate,
            TimeZoneId = e.TimeZoneId,
            OpeningHours = e.OpeningHours,
            TemporalStatus = e.CalculateTemporalStatus(),
            EditionYear = e.StartDate.Year,
            EditionNumber = e.EditionNumber,
            IsFeatured = e.IsFeatured,
            CoverImageUrl = e.CoverImageUrl,
            Gallery = e.Gallery,
            BrochureUrl = e.BrochureUrl,
            OfficialWebsiteUrl = e.OfficialWebsiteUrl,
            OrganizerName = e.OrganizerName,
            RegistrationWhatsAppNumber = resolvedRegistrationWhatsApp,
            UpdatedAt = DateTime.SpecifyKind(e.LastModifiedAtUtc ?? e.CreatedAtUtc, DateTimeKind.Utc),
            Alternates = BuildAlternates(e.Translations),
            Venue = new VenueBriefDto
            {
                Id = e.VenueId,
                Name = venueTrans?.Name ?? "N/A",
                Address = venueTrans?.Address ?? "N/A",
                City = venueTrans?.City ?? "N/A",
                Country = venueTrans?.Country ?? "N/A",
                CountryCode = CountryCodeHelper.ResolveIso2(e.Venue?.Translations),
                WebsiteUrl = e.Venue?.WebsiteUrl,
                Latitude = e.Venue?.Latitude,
                Longitude = e.Venue?.Longitude
            },
            Sectors = sectors,
            VisitorServices = visitorServices
        };
    }

    private static List<ExhibitionAlternateSlugDto> BuildAlternates(IEnumerable<ExhibitionTranslation> translations)
    {
        var order = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
        {
            [LocaleHelper.PrimaryDefaultLocale] = 0,
            [LocaleHelper.SecondaryFallbackLocale] = 1,
            [LocaleHelper.TertiaryFallbackLocale] = 2
        };

        return translations
            .Where(t => !string.IsNullOrWhiteSpace(t.Locale) && !string.IsNullOrWhiteSpace(t.Slug))
            .OrderBy(t => order.TryGetValue(t.Locale.Trim(), out var idx) ? idx : 99)
            .Select(t => new ExhibitionAlternateSlugDto
            {
                Locale = t.Locale.Trim().ToLowerInvariant(),
                Slug = t.Slug.Trim()
            })
            .ToList();
    }

    private async Task<List<Guid>> ValidateVisitorServiceIdsAsync(
        IEnumerable<Guid>? requestedIds,
        IReadOnlySet<Guid>? alreadyLinkedIds,
        CancellationToken cancellationToken)
    {
        var distinctIds = requestedIds?.Where(id => id != Guid.Empty).Distinct().ToList() ?? new List<Guid>();
        if (distinctIds.Count == 0)
        {
            return distinctIds;
        }

        var services = await _visitorServiceRepository.GetByIdsAsync(distinctIds, cancellationToken);
        if (services.Count != distinctIds.Count)
        {
            var foundIds = services.Select(s => s.Id).ToHashSet();
            var missingIds = distinctIds.Where(id => !foundIds.Contains(id));
            throw new BusinessRuleException(
                $"One or more visitor service IDs do not exist: {string.Join(", ", missingIds)}",
                "InvalidVisitorServiceIds");
        }

        var invalidInactive = services
            .Where(s => !s.IsActive && (alreadyLinkedIds == null || !alreadyLinkedIds.Contains(s.Id)))
            .ToList();

        if (invalidInactive.Any())
        {
            throw new BusinessRuleException(
                $"One or more selected visitor services are inactive: {string.Join(", ", invalidInactive.Select(s => s.Id))}",
                "InactiveVisitorServiceIds");
        }

        return distinctIds;
    }

    private static void NormalizeTranslationSlugs(IEnumerable<AdminExhibitionTranslationDto> translations)
    {
        foreach (var trans in translations)
        {
            if (!string.IsNullOrWhiteSpace(trans.Slug))
            {
                trans.Slug = trans.Slug.Trim().ToLowerInvariant();
            }
            else
            {
                trans.Slug = string.Empty;
            }
        }
    }
}
