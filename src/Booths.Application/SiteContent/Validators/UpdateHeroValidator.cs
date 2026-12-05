using Booths.Application.SiteContent.Dtos;
using FluentValidation;

namespace Booths.Application.SiteContent.Validators;

public class UpdateHeroValidator : AbstractValidator<UpdateHeroRequest>
{
    private static readonly string[] AllowedLocales = { "ar", "en", "tr" };

    public UpdateHeroValidator()
    {
        RuleFor(x => x.Translations)
            .NotEmpty().WithMessage("يجب توفير ترجمة واحدة على الأقل.")
            .Must(t => t != null && t.Any(item => item.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase)))
            .WithMessage("الترجمة العربية (ar) مطلوبة كأساس.");

        RuleFor(x => x.Translations)
            .Must(t =>
            {
                if (t == null) return true;
                var locales = t.Select(item => item.Locale?.ToLowerInvariant()).ToList();
                return locales.Count == locales.Distinct().Count();
            })
            .WithMessage("لا يمكن تكرار نفس اللغة.");

        RuleForEach(x => x.Translations).ChildRules(trans =>
        {
            trans.RuleFor(t => t.Locale)
                .NotEmpty().WithMessage("رمز اللغة مطلوب.")
                .Must(l => AllowedLocales.Contains(l.ToLowerInvariant()))
                .WithMessage("اللغة المدعومة هي ar أو en أو tr فقط.");

            trans.RuleFor(t => t.Badge)
                .NotEmpty().WithMessage("نص الشارة (Badge) مطلوب.")
                .MaximumLength(200).WithMessage("نص الشارة لا يتجاوز 200 حرف.");

            trans.RuleFor(t => t.TitlePart1)
                .NotEmpty().WithMessage("الجزء الأول من العنوان مطلوب.")
                .MaximumLength(150).WithMessage("الجزء الأول من العنوان لا يتجاوز 150 حرف.");

            trans.RuleFor(t => t.TitleHighlight)
                .NotEmpty().WithMessage("الجزء المميز من العنوان مطلوب.")
                .MaximumLength(150).WithMessage("الجزء المميز لا يتجاوز 150 حرف.");

            trans.RuleFor(t => t.TitlePart2)
                .MaximumLength(150).WithMessage("الجزء الثاني من العنوان لا يتجاوز 150 حرف.");

            trans.RuleFor(t => t.Description)
                .NotEmpty().WithMessage("الوصف التعريفي مطلوب.")
                .MaximumLength(1000).WithMessage("الوصف التعريفي لا يتجاوز 1000 حرف.");
        });
    }
}
