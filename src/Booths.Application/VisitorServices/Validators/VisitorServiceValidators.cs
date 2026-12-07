using Booths.Application.Common.Helpers;
using Booths.Application.VisitorServices.Dtos;
using Booths.Domain.Entities;
using FluentValidation;

namespace Booths.Application.VisitorServices.Validators;

public class VisitorServiceTranslationValidator : AbstractValidator<VisitorServiceTranslationDto>
{
    public VisitorServiceTranslationValidator()
    {
        RuleFor(x => x.Locale)
            .NotEmpty().WithMessage("رمز اللغة مطلوب.")
            .Must(l => !string.IsNullOrWhiteSpace(l) && LocaleHelper.SupportedLocales.Contains(l.Trim(), StringComparer.OrdinalIgnoreCase))
            .WithMessage("اللغة غير صالحة. اللغات المدعومة هي: 'ar'، 'en'، 'tr'.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("اسم الخدمة مطلوب.")
            .MaximumLength(250).WithMessage("يجب ألا يتجاوز اسم الخدمة 250 حرفاً.");

        RuleFor(x => x.Description)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.Description))
            .WithMessage("يجب ألا يتجاوز الوصف 500 حرف.");
    }
}

public class CreateVisitorServiceRequestValidator : AbstractValidator<CreateVisitorServiceRequest>
{
    public CreateVisitorServiceRequestValidator()
    {
        RuleFor(x => x.Slug)
            .MaximumLength(150).WithMessage("يجب ألا يتجاوز الرابط المختصر 150 حرفاً.")
            .Matches(@"^[a-z0-9\-_]+$").When(x => !string.IsNullOrWhiteSpace(x.Slug))
            .WithMessage("الرابط المختصر يجب أن يحتوي على حروف إنجليزية صغيرة أو أرقام أو شرطات فقط.");

        RuleFor(x => x.IconUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.IconUrl))
            .WithMessage("يجب ألا يتجاوز رابط الأيقونة 500 حرف.")
            .Must(BeValidUrlOrRelativePath).When(x => !string.IsNullOrWhiteSpace(x.IconUrl))
            .WithMessage("رابط الأيقونة غير صالح.");

        RuleFor(x => x.DisplayOrder)
            .GreaterThanOrEqualTo(0).WithMessage("ترتيب العرض يجب أن يكون رقماً غير سالب.");

        RuleFor(x => x.IsActive)
            .Must(v => v != true)
            .WithMessage("لا يمكن إنشاء الخدمة مفعّلة مباشرة؛ يتم إنشاؤها غير مفعّلة ثم تفعيلها.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("الترجمة العربية مطلوبة.")
            .Must(HaveArabicTranslation).WithMessage("الترجمة العربية ('ar') مطلوبة.")
            .Must(HaveUniqueLocales).WithMessage("يجب ألا تتكرر نفس اللغة في الترجمات.");

        RuleForEach(x => x.Translations).SetValidator(new VisitorServiceTranslationValidator());
    }

    internal static bool BeValidUrlOrRelativePath(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        var trimmed = url.Trim();
        if (trimmed.StartsWith('/') && !trimmed.StartsWith("//"))
        {
            return true;
        }
        return Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)
            && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }

    internal static bool HaveArabicTranslation(List<VisitorServiceTranslationDto>? translations)
    {
        if (translations == null || translations.Count == 0) return false;
        return translations.Any(t =>
            t.Locale != null &&
            t.Locale.Trim().Equals(LocaleHelper.PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(t.Name));
    }

    internal static bool HaveUniqueLocales(List<VisitorServiceTranslationDto>? translations)
    {
        if (translations == null) return true;
        var distinctCount = translations
            .Where(t => !string.IsNullOrWhiteSpace(t.Locale))
            .Select(t => t.Locale!.Trim().ToLowerInvariant())
            .Distinct()
            .Count();
        return distinctCount == translations.Count;
    }
}

public class UpdateVisitorServiceRequestValidator : AbstractValidator<UpdateVisitorServiceRequest>
{
    public UpdateVisitorServiceRequestValidator()
    {
        RuleFor(x => x.Slug)
            .MaximumLength(150).WithMessage("يجب ألا يتجاوز الرابط المختصر 150 حرفاً.")
            .Matches(@"^[a-z0-9\-_]+$").When(x => !string.IsNullOrWhiteSpace(x.Slug))
            .WithMessage("الرابط المختصر يجب أن يحتوي على حروف إنجليزية صغيرة أو أرقام أو شرطات فقط.");

        RuleFor(x => x.IconUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.IconUrl))
            .WithMessage("يجب ألا يتجاوز رابط الأيقونة 500 حرف.")
            .Must(CreateVisitorServiceRequestValidator.BeValidUrlOrRelativePath).When(x => !string.IsNullOrWhiteSpace(x.IconUrl))
            .WithMessage("رابط الأيقونة غير صالح.");

        RuleFor(x => x.DisplayOrder)
            .GreaterThanOrEqualTo(0).WithMessage("ترتيب العرض يجب أن يكون رقماً غير سالب.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("الترجمة العربية مطلوبة.")
            .Must(CreateVisitorServiceRequestValidator.HaveArabicTranslation).WithMessage("الترجمة العربية ('ar') مطلوبة.")
            .Must(CreateVisitorServiceRequestValidator.HaveUniqueLocales).WithMessage("يجب ألا تتكرر نفس اللغة في الترجمات.");

        RuleForEach(x => x.Translations).SetValidator(new VisitorServiceTranslationValidator());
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
    public static bool HaveArabicRequiredName(IEnumerable<VisitorServiceTranslation> translations)
    {
        return translations.Any(t =>
            t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(t.Name));
    }
}
