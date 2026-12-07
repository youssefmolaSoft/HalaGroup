using Booths.Application.Common.Helpers;
using Booths.Application.Exhibitions.Dtos.Admin;
using FluentValidation;

namespace Booths.Application.Exhibitions.Validators;

public class CreateExhibitionRequestValidator : AbstractValidator<CreateExhibitionRequest>
{
    private static readonly HashSet<string> AllowedLocales = new(StringComparer.OrdinalIgnoreCase) { "ar", "en", "tr" };

    public CreateExhibitionRequestValidator()
    {
        RuleFor(x => x.Type)
            .IsInEnum().WithMessage("نوع الفعالية غير صالح. يجب أن يكون Exhibition (0) أو Conference (1).");

        RuleFor(x => x.StartDate)
            .NotEmpty().WithMessage("StartDate is required.");

        RuleFor(x => x.EndDate)
            .NotEmpty().WithMessage("EndDate is required.")
            .GreaterThanOrEqualTo(x => x.StartDate)
            .WithMessage("EndDate must be greater than or equal to StartDate.");

        RuleFor(x => x.TimeZoneId)
            .NotEmpty().WithMessage("TimeZoneId is required.")
            .Must(BeAValidTimeZone).WithMessage("Invalid TimeZoneId.");

        RuleFor(x => x.VenueId)
            .NotEmpty().WithMessage("VenueId is required.");

        RuleFor(x => x.ContactPersonName)
            .MaximumLength(150).WithMessage("ContactPersonName must not exceed 150 characters.");

        RuleFor(x => x.ContactPhone)
            .Must(PhoneHelper.IsValidInternationalPhone)
            .WithMessage("ContactPhone must be a valid international phone number (e.g. +905551234567).");

        RuleFor(x => x.RegistrationWhatsAppNumber)
            .Must(PhoneHelper.IsValidInternationalPhone)
            .WithMessage("RegistrationWhatsAppNumber must be a valid international phone number (e.g. +905551234567).");

        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("الترجمة العربية مطلوبة.")
            .Must(HaveArabicTranslation).WithMessage("الترجمة العربية ('ar') مطلوبة.")
            .Must(HaveUniqueLocales).WithMessage("يجب ألا تتكرر نفس اللغة في الترجمات.");

        RuleForEach(x => x.Translations).SetValidator(new AdminExhibitionTranslationValidator());
    }

    private static bool BeAValidTimeZone(string timeZoneId)
    {
        if (string.IsNullOrWhiteSpace(timeZoneId)) return false;
        try
        {
            TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
            return true;
        }
        catch
        {
            return false;
        }
    }

    private static bool HaveArabicTranslation(List<AdminExhibitionTranslationDto> translations)
    {
        if (translations == null) return false;
        return translations.Any(t =>
            t.Locale != null &&
            t.Locale.Trim().Equals(LocaleHelper.PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(t.Name));
    }

    private static bool HaveUniqueLocales(List<AdminExhibitionTranslationDto> translations)
    {
        if (translations == null) return true;
        var distinctCount = translations.Select(t => t.Locale?.Trim().ToLowerInvariant()).Distinct().Count();
        return distinctCount == translations.Count;
    }
}

public class AdminExhibitionTranslationValidator : AbstractValidator<AdminExhibitionTranslationDto>
{
    private static readonly HashSet<string> AllowedLocales = new(StringComparer.OrdinalIgnoreCase) { "ar", "en", "tr" };

    public AdminExhibitionTranslationValidator()
    {
        RuleFor(x => x.Locale)
            .NotEmpty().WithMessage("Locale is required.")
            .Must(l => AllowedLocales.Contains(l.Trim()))
            .WithMessage("Locale must be one of: 'ar', 'en', 'tr'.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Name is required.")
            .MaximumLength(250).WithMessage("Name must not exceed 250 characters.");

        RuleFor(x => x.Slug)
            .NotEmpty().WithMessage("الرابط المختصر (Slug) مطلوب.")
            .MaximumLength(250).WithMessage("Slug must not exceed 250 characters.")
            .Matches(@"^[a-z0-9\-_\u0600-\u06FF]+$")
            .When(x => !string.IsNullOrEmpty(x.Slug), ApplyConditionTo.CurrentValidator)
            .WithMessage("Slug can only contain lowercase letters, numbers, hyphens, underscores, or Arabic characters.");

        RuleFor(x => x.ShortDescription)
            .MaximumLength(160).WithMessage("ShortDescription must not exceed 160 characters.");

        RuleFor(x => x.SeoTitle)
            .MaximumLength(100).WithMessage("SeoTitle must not exceed 100 characters.");

        RuleFor(x => x.SeoDescription)
            .MaximumLength(200).WithMessage("SeoDescription must not exceed 200 characters.");
    }
}
