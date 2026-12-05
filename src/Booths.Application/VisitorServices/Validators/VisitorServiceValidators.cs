using Booths.Application.VisitorServices.Dtos;
using Booths.Domain.Entities;
using FluentValidation;

namespace Booths.Application.VisitorServices.Validators;

public class VisitorServiceTranslationValidator : AbstractValidator<VisitorServiceTranslationDto>
{
    private static readonly HashSet<string> AllowedLocales = new(StringComparer.OrdinalIgnoreCase) { "ar", "en", "tr" };

    public VisitorServiceTranslationValidator()
    {
        RuleFor(x => x.Locale)
            .NotEmpty().WithMessage("Locale is required.")
            .Must(l => AllowedLocales.Contains(l.Trim()))
            .WithMessage("Locale must be one of: 'ar', 'en', 'tr'.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Name is required.")
            .MaximumLength(250).WithMessage("Name must not exceed 250 characters.");

        RuleFor(x => x.Description)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.Description))
            .WithMessage("Description must not exceed 500 characters.");
    }
}

public class CreateVisitorServiceRequestValidator : AbstractValidator<CreateVisitorServiceRequest>
{
    public CreateVisitorServiceRequestValidator()
    {
        RuleFor(x => x.Slug)
            .MaximumLength(150).WithMessage("Slug must not exceed 150 characters.")
            .Matches(@"^[a-z0-9\-_]+$").When(x => !string.IsNullOrWhiteSpace(x.Slug))
            .WithMessage("Slug must contain only lowercase English letters, numbers, hyphens, or underscores.");

        RuleFor(x => x.IconUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.IconUrl))
            .WithMessage("IconUrl must not exceed 500 characters.");

        RuleFor(x => x.DisplayOrder)
            .GreaterThanOrEqualTo(0).WithMessage("DisplayOrder must be non-negative.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("At least one translation is required.")
            .Must(HaveUniqueLocales).WithMessage("Translations must have unique locales.");

        RuleForEach(x => x.Translations).SetValidator(new VisitorServiceTranslationValidator());
    }

    private static bool HaveUniqueLocales(List<VisitorServiceTranslationDto> translations)
    {
        if (translations == null) return true;
        var distinctCount = translations.Select(t => t.Locale?.Trim().ToLowerInvariant()).Distinct().Count();
        return distinctCount == translations.Count;
    }
}

public class UpdateVisitorServiceRequestValidator : AbstractValidator<UpdateVisitorServiceRequest>
{
    public UpdateVisitorServiceRequestValidator()
    {
        RuleFor(x => x.Slug)
            .MaximumLength(150).WithMessage("Slug must not exceed 150 characters.")
            .Matches(@"^[a-z0-9\-_]+$").When(x => !string.IsNullOrWhiteSpace(x.Slug))
            .WithMessage("Slug must contain only lowercase English letters, numbers, hyphens, or underscores.");

        RuleFor(x => x.IconUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.IconUrl))
            .WithMessage("IconUrl must not exceed 500 characters.");

        RuleFor(x => x.DisplayOrder)
            .GreaterThanOrEqualTo(0).WithMessage("DisplayOrder must be non-negative.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("At least one translation is required.")
            .Must(HaveUniqueLocales).WithMessage("Translations must have unique locales.");

        RuleForEach(x => x.Translations).SetValidator(new VisitorServiceTranslationValidator());
    }

    private static bool HaveUniqueLocales(List<VisitorServiceTranslationDto> translations)
    {
        if (translations == null) return true;
        var distinctCount = translations.Select(t => t.Locale?.Trim().ToLowerInvariant()).Distinct().Count();
        return distinctCount == translations.Count;
    }
}

public class ReorderVisitorServicesRequestValidator : AbstractValidator<ReorderVisitorServicesRequest>
{
    public ReorderVisitorServicesRequestValidator()
    {
        RuleFor(x => x.Items)
            .NotEmpty().WithMessage("Reorder items list cannot be empty.")
            .Must(items => items == null || items.Select(i => i.Id).Distinct().Count() == items.Count)
            .WithMessage("Duplicate visitor service IDs are not allowed.");

        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.Id).NotEmpty().WithMessage("Service ID is required.");
            item.RuleFor(i => i.DisplayOrder).GreaterThanOrEqualTo(0).WithMessage("DisplayOrder must be non-negative.");
        });
    }
}

public static class VisitorServicePublishRules
{
    public static bool HaveArabicAndEnglishNames(IEnumerable<VisitorServiceTranslation> translations)
    {
        var arValid = translations.Any(t =>
            t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(t.Name));

        var enValid = translations.Any(t =>
            t.Locale.Equals("en", StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(t.Name));

        return arValid && enValid;
    }
}
