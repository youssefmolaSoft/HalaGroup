using System.Text.RegularExpressions;
using Booths.Application.ServicePages.Dtos;
using Booths.Domain.Entities;
using FluentValidation;

namespace Booths.Application.ServicePages.Validators;

public partial class SaveServicePageValidator : AbstractValidator<SaveServicePageRequest>
{
    [GeneratedRegex("^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    private static partial Regex SlugRegex();

    public SaveServicePageValidator()
    {
        RuleFor(x => x.Slug)
            .NotEmpty().WithMessage("الرابط (Slug) مطلوب.")
            .MaximumLength(150).WithMessage("الرابط يجب ألا يتجاوز 150 حرفاً.")
            .Must(s => !string.IsNullOrWhiteSpace(s) && SlugRegex().IsMatch(s.Trim().ToLowerInvariant()))
            .WithMessage("الرابط يجب أن يحتوي على حروف إنجليزية صغيرة وأرقام وشرطات (-) فقط.");

        RuleFor(x => x.IconKey)
            .NotEmpty().WithMessage("الأيقونة مطلوبة.")
            .Must(k => !string.IsNullOrWhiteSpace(k) && ServicePagesConstants.AllowedIconKeys.Contains(k.Trim()))
            .WithMessage("مفتاح الأيقونة غير مدعوم.");

        RuleFor(x => x.CtaCustomUrl)
            .NotEmpty().WithMessage("الرابط المخصص مطلوب عند اختيار وضع رابط مخصص.")
            .When(x => x.CtaMode == ServicePageCtaMode.Custom);

        RuleFor(x => x.CtaCustomUrl)
            .MaximumLength(500).WithMessage("الرابط المخصص يجب ألا يتجاوز 500 حرف.")
            .Must(url => Uri.TryCreate(url!.Trim(), UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps)
            .WithMessage("الرابط المخصص يجب أن يكون رابطاً صحيحاً يبدأ بـ https://.")
            .When(x => !string.IsNullOrWhiteSpace(x.CtaCustomUrl));

        RuleFor(x => x.Benefits)
            .Must(b => b == null || b.Count <= ServicePagesConstants.MaxBenefits)
            .WithMessage($"الحد الأقصى للمميزات هو {ServicePagesConstants.MaxBenefits} بطاقات.");

        RuleForEach(x => x.Benefits).SetValidator(new AdminServiceBenefitValidator());
        RuleForEach(x => x.Translations).SetValidator(new AdminServicePageTranslationValidator());
    }
}

public class AdminServicePageTranslationValidator : AbstractValidator<AdminServicePageTranslationDto>
{
    public AdminServicePageTranslationValidator()
    {
        RuleFor(x => x.Locale)
            .NotEmpty()
            .Must(l => ServicePagesConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
            .WithMessage("اللغة غير مدعومة.");

        RuleFor(x => x.Title)
            .NotEmpty()
            .When(x => x.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
            .WithMessage("عنوان الصفحة بالعربية مطلوب.");

        RuleFor(x => x.Title).MaximumLength(150);
        RuleFor(x => x.ShortDescription).MaximumLength(300);
        RuleFor(x => x.Description).MaximumLength(4000);
        RuleFor(x => x.Intro).MaximumLength(1000);
        RuleFor(x => x.CoverImageAlt).MaximumLength(250);
        RuleFor(x => x.SeoTitle).MaximumLength(160);
        RuleFor(x => x.SeoDescription).MaximumLength(320);
        RuleFor(x => x.ExhibitionsSectionTitle).MaximumLength(200);
        RuleFor(x => x.EmptyTitle).MaximumLength(200);
        RuleFor(x => x.EmptyText).MaximumLength(500);
        RuleFor(x => x.CtaTitle).MaximumLength(200);
        RuleFor(x => x.CtaText).MaximumLength(500);
        RuleFor(x => x.CtaButtonLabel).MaximumLength(100);
    }
}

public class AdminServiceBenefitValidator : AbstractValidator<AdminServiceBenefitDto>
{
    public AdminServiceBenefitValidator()
    {
        RuleFor(x => x.IconKey)
            .NotEmpty().WithMessage("أيقونة الميزة مطلوبة.")
            .Must(k => !string.IsNullOrWhiteSpace(k) && ServicePagesConstants.AllowedIconKeys.Contains(k.Trim()))
            .WithMessage("أيقونة الميزة غير مدعومة.");

        RuleForEach(x => x.Translations).ChildRules(tr =>
        {
            tr.RuleFor(t => t.Locale)
                .NotEmpty()
                .Must(l => ServicePagesConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                .WithMessage("اللغة غير مدعومة.");

            tr.RuleFor(t => t.Title)
                .NotEmpty()
                .When(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
                .WithMessage("عنوان الميزة بالعربية مطلوب.");

            tr.RuleFor(t => t.Title).MaximumLength(150);
            tr.RuleFor(t => t.Description).MaximumLength(400);
        });
    }
}
