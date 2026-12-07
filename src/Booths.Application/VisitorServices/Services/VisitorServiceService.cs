using System.Text.RegularExpressions;
using Booths.Application.Common.Exceptions;
using Booths.Application.Common.Helpers;
using Booths.Application.VisitorServices.Dtos;
using Booths.Application.VisitorServices.Interfaces;
using Booths.Application.VisitorServices.Validators;
using Booths.Domain.Entities;
using FluentValidation;

namespace Booths.Application.VisitorServices.Services;

public class VisitorServiceService : IVisitorServiceService
{
    private readonly IVisitorServiceRepository _repository;
    private readonly IValidator<CreateVisitorServiceRequest> _createValidator;
    private readonly IValidator<UpdateVisitorServiceRequest> _updateValidator;
    private readonly IValidator<ReorderVisitorServicesRequest> _reorderValidator;

    public VisitorServiceService(
        IVisitorServiceRepository repository,
        IValidator<CreateVisitorServiceRequest> createValidator,
        IValidator<UpdateVisitorServiceRequest> updateValidator,
        IValidator<ReorderVisitorServicesRequest> reorderValidator)
    {
        _repository = repository;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
        _reorderValidator = reorderValidator;
    }

    public async Task<IReadOnlyList<VisitorServicePublicDto>> GetPublicVisitorServicesAsync(
        string? locale = null,
        CancellationToken cancellationToken = default)
    {
        var services = await _repository.GetAllAsync(activeOnly: true, cancellationToken);

        return services
            .Where(s => s.Translations.Any())
            .Select(s =>
            {
                var (resolved, _) = LocaleHelper.ResolveVisitorServiceTranslation(s.Translations, locale);
                return new
                {
                    s.DisplayOrder,
                    Dto = new VisitorServicePublicDto(
                        s.Id,
                        resolved.Name,
                        s.Slug,
                        resolved.Description,
                        s.IconUrl)
                };
            })
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.Dto.Name, StringComparer.OrdinalIgnoreCase)
            .Select(x => x.Dto)
            .ToList();
    }

    public async Task<IReadOnlyList<AdminVisitorServiceDto>> GetAdminVisitorServicesAsync(
        string? locale = null,
        CancellationToken cancellationToken = default)
    {
        var services = await _repository.GetAllAsync(activeOnly: false, cancellationToken);

        return services
            .Select(s => MapToAdminDto(s, locale))
            .OrderBy(d => d.DisplayOrder)
            .ThenBy(d => d.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    public async Task<AdminVisitorServiceDto?> GetAdminVisitorServiceByIdAsync(
        Guid id,
        string? locale = null,
        CancellationToken cancellationToken = default)
    {
        var service = await _repository.GetByIdAsync(id, cancellationToken);
        return service == null ? null : MapToAdminDto(service, locale);
    }

    public async Task<AdminVisitorServiceDto> CreateAsync(
        CreateVisitorServiceRequest request,
        CancellationToken cancellationToken = default)
    {
        var preNormalized = string.IsNullOrWhiteSpace(request.Slug)
            ? request
            : request with { Slug = request.Slug.Trim().ToLowerInvariant() };
        await ValidateOrThrowAsync(_createValidator, preNormalized, cancellationToken);

        var slug = ResolveSlug(preNormalized.Slug, preNormalized.Translations);
        var normalizedRequest = preNormalized with { Slug = slug };
        await ValidateOrThrowAsync(_createValidator, normalizedRequest, cancellationToken);

        if (await _repository.SlugExistsAsync(slug, null, cancellationToken))
        {
            throw new BusinessRuleException($"الرابط المختصر '{slug}' مستخدم بالفعل.", "DuplicateSlug");
        }

        var service = new VisitorService
        {
            Slug = slug,
            IconUrl = string.IsNullOrWhiteSpace(request.IconUrl) ? null : request.IconUrl.Trim(),
            DisplayOrder = request.DisplayOrder,
            IsActive = false, // Always default to inactive until explicitly activated/published
            Translations = request.Translations!.Select(t => new VisitorServiceTranslation
            {
                Locale = t.Locale!.Trim().ToLowerInvariant(),
                Name = t.Name!.Trim(),
                Description = string.IsNullOrWhiteSpace(t.Description) ? null : t.Description.Trim()
            }).ToList()
        };

        await _repository.AddAsync(service, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        return MapToAdminDto(service, null);
    }

    public async Task<AdminVisitorServiceDto> UpdateAsync(
        Guid id,
        UpdateVisitorServiceRequest request,
        CancellationToken cancellationToken = default)
    {
        var preNormalized = string.IsNullOrWhiteSpace(request.Slug)
            ? request
            : request with { Slug = request.Slug.Trim().ToLowerInvariant() };
        await ValidateOrThrowAsync(_updateValidator, preNormalized, cancellationToken);

        var slug = ResolveSlug(preNormalized.Slug, preNormalized.Translations);
        var normalizedRequest = preNormalized with { Slug = slug };
        await ValidateOrThrowAsync(_updateValidator, normalizedRequest, cancellationToken);

        var service = await _repository.GetByIdAsync(id, cancellationToken);
        if (service == null)
        {
            throw new NotFoundException(nameof(VisitorService), id);
        }

        if (await _repository.SlugExistsAsync(slug, id, cancellationToken))
        {
            throw new BusinessRuleException($"الرابط المختصر '{slug}' مستخدم بالفعل.", "DuplicateSlug");
        }

        service.Slug = slug;
        service.IconUrl = string.IsNullOrWhiteSpace(request.IconUrl) ? null : request.IconUrl.Trim();
        service.DisplayOrder = request.DisplayOrder;

        // Upsert translations
        var updatedLocales = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var t in request.Translations!)
        {
            var locale = t.Locale!.Trim().ToLowerInvariant();
            updatedLocales.Add(locale);

            var existing = service.Translations.FirstOrDefault(x => x.Locale.Equals(locale, StringComparison.OrdinalIgnoreCase));
            if (existing != null)
            {
                existing.Name = t.Name!.Trim();
                existing.Description = string.IsNullOrWhiteSpace(t.Description) ? null : t.Description.Trim();
            }
            else
            {
                service.Translations.Add(new VisitorServiceTranslation
                {
                    VisitorServiceId = service.Id,
                    Locale = locale,
                    Name = t.Name!.Trim(),
                    Description = string.IsNullOrWhiteSpace(t.Description) ? null : t.Description.Trim()
                });
            }
        }

        var toRemove = service.Translations.Where(x => !updatedLocales.Contains(x.Locale)).ToList();
        foreach (var r in toRemove)
        {
            service.Translations.Remove(r);
        }

        if (request.IsActive.HasValue)
        {
            if (request.IsActive.Value && !VisitorServicePublishRules.HaveArabicRequiredName(service.Translations))
            {
                throw new BusinessRuleException(
                    "لا يمكن تفعيل الخدمة بدون إدخال الاسم باللغة العربية ('ar').",
                    "PublishingRequirementFailed");
            }
            service.IsActive = request.IsActive.Value;
        }
        else if (service.IsActive && !VisitorServicePublishRules.HaveArabicRequiredName(service.Translations))
        {
            throw new BusinessRuleException(
                "الخدمة المفعّلة يجب أن تحتوي على الاسم باللغة العربية ('ar').",
                "PublishingRequirementFailed");
        }

        _repository.Update(service);
        await _repository.SaveChangesAsync(cancellationToken);

        return MapToAdminDto(service, null);
    }

    public async Task<AdminVisitorServiceDto> ActivateAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var service = await _repository.GetByIdAsync(id, cancellationToken);
        if (service == null)
        {
            throw new NotFoundException(nameof(VisitorService), id);
        }

        if (!VisitorServicePublishRules.HaveArabicRequiredName(service.Translations))
        {
            throw new BusinessRuleException(
                "لا يمكن تفعيل الخدمة بدون إدخال الاسم باللغة العربية ('ar').",
                "PublishingRequirementFailed");
        }

        service.IsActive = true;
        _repository.Update(service);
        await _repository.SaveChangesAsync(cancellationToken);

        return MapToAdminDto(service, null);
    }

    public async Task<AdminVisitorServiceDto> DeactivateAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var service = await _repository.GetByIdAsync(id, cancellationToken);
        if (service == null)
        {
            throw new NotFoundException(nameof(VisitorService), id);
        }

        service.IsActive = false;
        _repository.Update(service);
        await _repository.SaveChangesAsync(cancellationToken);

        return MapToAdminDto(service, null);
    }

    public async Task ReorderAsync(ReorderVisitorServicesRequest request, CancellationToken cancellationToken = default)
    {
        await ValidateOrThrowAsync(_reorderValidator, request, cancellationToken);

        var ids = request.Items.Select(i => i.Id).ToList();
        var services = await _repository.GetByIdsAsync(ids, cancellationToken);

        if (services.Count != ids.Count)
        {
            var foundIds = services.Select(s => s.Id).ToHashSet();
            var missing = ids.Where(id => !foundIds.Contains(id));
            throw new BusinessRuleException(
                $"One or more visitor services were not found: {string.Join(", ", missing)}",
                "VisitorServiceNotFound");
        }

        var orderMap = request.Items.ToDictionary(i => i.Id, i => i.DisplayOrder);
        foreach (var service in services)
        {
            service.DisplayOrder = orderMap[service.Id];
            _repository.Update(service);
        }

        await _repository.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var service = await _repository.GetByIdAsync(id, cancellationToken);
        if (service == null)
        {
            throw new NotFoundException(nameof(VisitorService), id);
        }

        if (await _repository.IsLinkedToAnyExhibitionAsync(id, cancellationToken))
        {
            throw new BusinessRuleException(
                "Cannot delete visitor service because it is linked to one or more exhibitions or conferences. Deactivate it instead.",
                "VisitorServiceLinkedToExhibitions");
        }

        _repository.Delete(service);
        await _repository.SaveChangesAsync(cancellationToken);
    }

    private static string ResolveSlug(string? requestedSlug, IEnumerable<VisitorServiceTranslationDto>? translations)
    {
        if (!string.IsNullOrWhiteSpace(requestedSlug))
        {
            return requestedSlug.Trim().ToLowerInvariant();
        }

        // Auto-generate from English name only (never Arabic)
        var enName = translations?
            .FirstOrDefault(t => t.Locale != null && t.Locale.Trim().Equals("en", StringComparison.OrdinalIgnoreCase))?
            .Name;

        var rawSlug = SlugHelper.GenerateSlug(enName);
        var asciiSlug = Regex.Replace(rawSlug, @"[^a-z0-9\-_]", "").Trim('-');

        if (string.IsNullOrWhiteSpace(asciiSlug))
        {
            throw new BusinessRuleException(
                "الرابط المختصر (Slug) مطلوب إذا لم يتوفر اسم إنجليزي بحروف لاتينية.",
                "MissingSlug");
        }

        return asciiSlug;
    }

    private static async Task ValidateOrThrowAsync<T>(
        IValidator<T> validator,
        T instance,
        CancellationToken cancellationToken)
    {
        var result = await validator.ValidateAsync(instance, cancellationToken);
        if (!result.IsValid)
        {
            var errors = result.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
            throw new BusinessRuleException("Validation failed for visitor service.", errors, "ValidationError");
        }
    }

    private static AdminVisitorServiceDto MapToAdminDto(VisitorService service, string? locale)
    {
        string name = string.Empty;
        string? description = null;

        if (service.Translations.Any())
        {
            var (resolved, _) = LocaleHelper.ResolveVisitorServiceTranslation(service.Translations, locale);
            name = resolved.Name;
            description = resolved.Description;
        }

        return new AdminVisitorServiceDto(
            service.Id,
            service.Slug,
            service.IconUrl,
            service.DisplayOrder,
            service.IsActive,
            name,
            description,
            service.Translations
                .OrderBy(t => t.Locale)
                .Select(t => new VisitorServiceTranslationDto(t.Locale, t.Name, t.Description))
                .ToList(),
            service.CreatedAtUtc,
            service.LastModifiedAtUtc
        );
    }
}
