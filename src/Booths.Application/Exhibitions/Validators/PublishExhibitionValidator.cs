using Booths.Application.Common.Helpers;
using Booths.Domain.Entities;
using FluentValidation;

namespace Booths.Application.Exhibitions.Validators;

public class PublishExhibitionValidator : AbstractValidator<Exhibition>
{
    public PublishExhibitionValidator()
    {
        RuleFor(e => e.Translations)
            .Must(HaveArabicPublishingRequirements)
            .WithMessage("يتطلب النشر وجود الترجمة العربية ('ar') مع اسم ووصف مختصر صالحين.");
    }

    public static bool HaveArabicPublishingRequirements(ICollection<ExhibitionTranslation>? translations)
    {
        if (translations == null || translations.Count == 0) return false;

        var ar = translations.FirstOrDefault(t =>
            t.Locale.Equals(LocaleHelper.PrimaryDefaultLocale, StringComparison.OrdinalIgnoreCase));

        return ar != null &&
               !string.IsNullOrWhiteSpace(ar.Name) &&
               !string.IsNullOrWhiteSpace(ar.ShortDescription);
    }
}
