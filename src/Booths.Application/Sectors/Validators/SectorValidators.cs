using Booths.Application.Common.Helpers;
using Booths.Application.Sectors.Dtos;
using FluentValidation;

namespace Booths.Application.Sectors.Validators;

public class SectorTranslationValidator : AbstractValidator<SectorTranslationDto>
{
    public SectorTranslationValidator()
    {
        RuleFor(x => x.Locale)
            .NotEmpty().WithMessage("رمز اللغة مطلوب.")
            .Must(l => !string.IsNullOrWhiteSpace(l) && LocaleHelper.SupportedLocales.Contains(l.Trim(), StringComparer.OrdinalIgnoreCase))
            .WithMessage("اللغة غير صالحة. اللغات المدعومة هي: 'ar'، 'en'، 'tr'.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("اسم القطاع مطلوب.")
            .MaximumLength(250).WithMessage("يجب ألا يتجاوز اسم القطاع 250 حرفاً.");

        RuleFor(x => x.Slug)
            .NotEmpty().WithMessage("الرابط المختصر (Slug) مطلوب.")
            .MaximumLength(250).WithMessage("يجب ألا يتجاوز الرابط المختصر 250 حرفاً.")
            .Matches(@"^[a-z0-9\-_\u0600-\u06FF]+$")
            .When(x => !string.IsNullOrEmpty(x.Slug), ApplyConditionTo.CurrentValidator)
            .WithMessage("الرابط المختصر يمكن أن يحتوي فقط على حروف إنجليزية صغيرة أو أرقام أو شرطات أو حروف عربية.");
    }
}

public class CreateSectorRequestValidator : AbstractValidator<CreateSectorRequest>
{
    public CreateSectorRequestValidator()
    {
        RuleFor(x => x.IconUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.IconUrl))
            .WithMessage("يجب ألا يتجاوز رابط الأيقونة 500 حرف.")
            .Must(BeValidUrlOrRelativePath).When(x => !string.IsNullOrWhiteSpace(x.IconUrl))
            .WithMessage("رابط الأيقونة غير صالح. يجب أن يكون رابطاً صحيحاً (http/https) أو مساراً نسبياً يبدأ بـ /.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("الترجمة العربية مطلوبة.")
            .Must(HaveArabicTranslation).WithMessage("الترجمة العربية ('ar') مطلوبة.")
            .Must(HaveUniqueLocales).WithMessage("يجب ألا تتكرر نفس اللغة في الترجمات.");

        RuleForEach(x => x.Translations).SetValidator(new SectorTranslationValidator());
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

    internal static bool HaveArabicTranslation(List<SectorTranslationDto>? translations)
    {
        if (translations == null || translations.Count == 0) return false;
        return translations.Any(t =>
            t.Locale != null &&
            t.Locale.Trim().Equals(LocaleHelper.PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(t.Name) &&
            !string.IsNullOrWhiteSpace(t.Slug));
    }

    internal static bool HaveUniqueLocales(List<SectorTranslationDto>? translations)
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

public class UpdateSectorRequestValidator : AbstractValidator<UpdateSectorRequest>
{
    public UpdateSectorRequestValidator()
    {
        RuleFor(x => x.IconUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.IconUrl))
            .WithMessage("يجب ألا يتجاوز رابط الأيقونة 500 حرف.")
            .Must(CreateSectorRequestValidator.BeValidUrlOrRelativePath).When(x => !string.IsNullOrWhiteSpace(x.IconUrl))
            .WithMessage("رابط الأيقونة غير صالح. يجب أن يكون رابطاً صحيحاً (http/https) أو مساراً نسبياً يبدأ بـ /.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("الترجمة العربية مطلوبة.")
            .Must(CreateSectorRequestValidator.HaveArabicTranslation).WithMessage("الترجمة العربية ('ar') مطلوبة.")
            .Must(CreateSectorRequestValidator.HaveUniqueLocales).WithMessage("يجب ألا تتكرر نفس اللغة في الترجمات.");

        RuleForEach(x => x.Translations).SetValidator(new SectorTranslationValidator());
    }
}
