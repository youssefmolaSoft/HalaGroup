using Booths.Domain.Entities;
using FluentValidation;

namespace Booths.Application.Exhibitions.Validators;

public class PublishExhibitionValidator : AbstractValidator<Exhibition>
{
    public PublishExhibitionValidator()
    {
        RuleFor(e => e.Translations)
            .Must(HaveArabicAndEnglishPublishingRequirements)
            .WithMessage("Publishing requires at least Arabic ('ar') and English ('en') translations, each with a valid Name and a ShortDescription.");
    }

    public static bool HaveArabicAndEnglishPublishingRequirements(ICollection<ExhibitionTranslation>? translations)
    {
        if (translations == null || translations.Count == 0) return false;

        var ar = translations.FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase));
        var en = translations.FirstOrDefault(t => t.Locale.Equals("en", StringComparison.OrdinalIgnoreCase));

        if (ar == null || string.IsNullOrWhiteSpace(ar.Name) || string.IsNullOrWhiteSpace(ar.ShortDescription))
        {
            return false;
        }

        if (en == null || string.IsNullOrWhiteSpace(en.Name) || string.IsNullOrWhiteSpace(en.ShortDescription))
        {
            return false;
        }

        return true;
    }
}
