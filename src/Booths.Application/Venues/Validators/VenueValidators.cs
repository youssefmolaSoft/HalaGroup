using Booths.Application.Common.Helpers;
using Booths.Application.Venues.Dtos;
using FluentValidation;

namespace Booths.Application.Venues.Validators;

public class VenueTranslationValidator : AbstractValidator<VenueTranslationDto>
{
    public VenueTranslationValidator()
    {
        RuleFor(x => x.Locale)
            .NotEmpty().WithMessage("رمز اللغة مطلوب.")
            .Must(l => !string.IsNullOrWhiteSpace(l) && LocaleHelper.SupportedLocales.Contains(l.Trim(), StringComparer.OrdinalIgnoreCase))
            .WithMessage("اللغة غير صالحة. اللغات المدعومة هي: 'ar'، 'en'، 'tr'.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("اسم المكان مطلوب.")
            .MaximumLength(250).WithMessage("يجب ألا يتجاوز اسم المكان 250 حرفاً.");

        RuleFor(x => x.Address)
            .NotEmpty().WithMessage("العنوان مطلوب.")
            .MaximumLength(500).WithMessage("يجب ألا يتجاوز العنوان 500 حرف.");

        RuleFor(x => x.City)
            .NotEmpty().WithMessage("المدينة مطلوبة.")
            .MaximumLength(100).WithMessage("يجب ألا تتجاوز المدينة 100 حرف.");

        RuleFor(x => x.Country)
            .NotEmpty().WithMessage("الدولة مطلوبة.")
            .MaximumLength(100).WithMessage("يجب ألا تتجاوز الدولة 100 حرف.");
    }
}

public class CreateVenueRequestValidator : AbstractValidator<CreateVenueRequest>
{
    public CreateVenueRequestValidator()
    {
        RuleFor(x => x.WebsiteUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.WebsiteUrl))
            .WithMessage("يجب ألا يتجاوز رابط الموقع 500 حرف.");

        RuleFor(x => x.Latitude)
            .MaximumLength(50).When(x => !string.IsNullOrEmpty(x.Latitude))
            .WithMessage("يجب ألا يتجاوز خط العرض 50 حرفاً.");

        RuleFor(x => x.Longitude)
            .MaximumLength(50).When(x => !string.IsNullOrEmpty(x.Longitude))
            .WithMessage("يجب ألا يتجاوز خط الطول 50 حرفاً.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("الترجمة العربية مطلوبة.")
            .Must(HaveArabicTranslation).WithMessage("الترجمة العربية ('ar') مطلوبة.")
            .Must(HaveUniqueLocales).WithMessage("يجب ألا تتكرر نفس اللغة في الترجمات.");

        RuleForEach(x => x.Translations).SetValidator(new VenueTranslationValidator());
    }

    internal static bool HaveArabicTranslation(List<VenueTranslationDto>? translations)
    {
        if (translations == null || translations.Count == 0) return false;
        return translations.Any(t =>
            t.Locale != null &&
            t.Locale.Trim().Equals(LocaleHelper.PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(t.Name) &&
            !string.IsNullOrWhiteSpace(t.Address) &&
            !string.IsNullOrWhiteSpace(t.City) &&
            !string.IsNullOrWhiteSpace(t.Country));
    }

    internal static bool HaveUniqueLocales(List<VenueTranslationDto>? translations)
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

public class UpdateVenueRequestValidator : AbstractValidator<UpdateVenueRequest>
{
    public UpdateVenueRequestValidator()
    {
        RuleFor(x => x.WebsiteUrl)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.WebsiteUrl))
            .WithMessage("يجب ألا يتجاوز رابط الموقع 500 حرف.");

        RuleFor(x => x.Latitude)
            .MaximumLength(50).When(x => !string.IsNullOrEmpty(x.Latitude))
            .WithMessage("يجب ألا يتجاوز خط العرض 50 حرفاً.");

        RuleFor(x => x.Longitude)
            .MaximumLength(50).When(x => !string.IsNullOrEmpty(x.Longitude))
            .WithMessage("يجب ألا يتجاوز خط الطول 50 حرفاً.");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("الترجمة العربية مطلوبة.")
            .Must(CreateVenueRequestValidator.HaveArabicTranslation).WithMessage("الترجمة العربية ('ar') مطلوبة.")
            .Must(CreateVenueRequestValidator.HaveUniqueLocales).WithMessage("يجب ألا تتكرر نفس اللغة في الترجمات.");

        RuleForEach(x => x.Translations).SetValidator(new VenueTranslationValidator());
    }
}
