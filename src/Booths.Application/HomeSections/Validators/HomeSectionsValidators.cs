using Booths.Application.HomeSections.Dtos;
using FluentValidation;

namespace Booths.Application.HomeSections.Validators;

public class AdminSectionTranslationValidator : AbstractValidator<AdminSectionTranslationDto>
{
    public AdminSectionTranslationValidator()
    {
        RuleFor(x => x.Locale)
            .NotEmpty()
            .Must(l => HomeSectionsConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
            .WithMessage("اللغة غير مدعومة.");

        RuleFor(x => x.Title)
            .NotEmpty()
            .When(x => x.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
            .WithMessage("عنوان السكشن بالعربية مطلوب.");

        RuleFor(x => x.Title)
            .MaximumLength(200)
            .WithMessage("العنوان يجب ألا يتجاوز 200 حرف.");

        RuleFor(x => x.Subtitle)
            .MaximumLength(300)
            .WithMessage("العنوان الفرعي يجب ألا يتجاوز 300 حرف.");
    }
}

public class UpdateHomeServicesSectionValidator : AbstractValidator<UpdateHomeServicesSectionRequest>
{
    public UpdateHomeServicesSectionValidator()
    {
        RuleForEach(x => x.Translations).SetValidator(new AdminSectionTranslationValidator());

        RuleFor(x => x.Services)
            .Must(list => list == null || list.Count(s => s.ShowOnHome) <= HomeSectionsConstants.MaxHomeServices)
            .WithMessage($"الحد الأقصى للخدمات المعروضة في الصفحة الرئيسية هو {HomeSectionsConstants.MaxHomeServices} خدمات.");
    }
}

public class UpdateSectionSettingsValidator : AbstractValidator<UpdateSectionSettingsRequest>
{
    public UpdateSectionSettingsValidator()
    {
        RuleForEach(x => x.Translations).SetValidator(new AdminSectionTranslationValidator());
    }
}

public class UpsertTestimonialValidator : AbstractValidator<UpsertTestimonialRequest>
{
    public UpsertTestimonialValidator()
    {
        RuleFor(x => x.AuthorName)
            .NotEmpty().WithMessage("اسم صاحب الرأي مطلوب.")
            .MaximumLength(120).WithMessage("اسم صاحب الرأي يجب ألا يتجاوز 120 حرفاً.");

        RuleFor(x => x.Rating)
            .InclusiveBetween(1, 5)
            .When(x => x.Rating.HasValue)
            .WithMessage("التقييم يجب أن يكون بين 1 و 5.");

        RuleFor(x => x.AvatarUrl)
            .MaximumLength(500);

        RuleForEach(x => x.Translations).ChildRules(t =>
        {
            t.RuleFor(x => x.Locale)
                .NotEmpty()
                .Must(l => HomeSectionsConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                .WithMessage("اللغة غير مدعومة.");

            t.RuleFor(x => x.AuthorRole)
                .MaximumLength(150)
                .WithMessage("المنصب/الشركة يجب ألا يتجاوز 150 حرفاً.");

            t.RuleFor(x => x.Quote)
                .NotEmpty()
                .When(x => x.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
                .WithMessage("نص الرأي بالعربية مطلوب.");

            t.RuleFor(x => x.Quote)
                .MaximumLength(HomeSectionsConstants.MaxQuoteLength)
                .WithMessage($"نص الرأي يجب ألا يتجاوز {HomeSectionsConstants.MaxQuoteLength} حرفاً.");
        });
    }
}

public class UpdateGallerySectionValidator : AbstractValidator<UpdateGallerySectionRequest>
{
    public UpdateGallerySectionValidator()
    {
        RuleForEach(x => x.Translations).SetValidator(new AdminSectionTranslationValidator());

        RuleFor(x => x.Images)
            .Must(imgs => imgs == null || imgs.Count(i => i.IsActive) <= HomeSectionsConstants.MaxActiveGalleryImages)
            .WithMessage($"الحد الأقصى للصور النشطة في المعرض هو {HomeSectionsConstants.MaxActiveGalleryImages} صورة.");

        RuleForEach(x => x.Images).ChildRules(img =>
        {
            img.RuleFor(i => i.Translations)
                .Must((item, trans) =>
                {
                    if (!item.IsActive) return true;
                    var arAlt = trans?.FirstOrDefault(t => t.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))?.AltText;
                    return !string.IsNullOrWhiteSpace(arAlt);
                })
                .WithMessage("النص البديل (Alt Text) باللغة العربية مطلوب لكل صورة نشطة.");

            img.RuleForEach(i => i.Translations).ChildRules(t =>
            {
                t.RuleFor(x => x.Locale)
                    .NotEmpty()
                    .Must(l => HomeSectionsConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                    .WithMessage("اللغة غير مدعومة.");

                t.RuleFor(x => x.AltText)
                    .MaximumLength(200)
                    .WithMessage("النص البديل يجب ألا يتجاوز 200 حرف.");

                t.RuleFor(x => x.Caption)
                    .MaximumLength(300)
                    .WithMessage("التعليق يجب ألا يتجاوز 300 حرف.");
            });
        });
    }
}

public class UpdateHomeContactCtaValidator : AbstractValidator<UpdateHomeContactCtaRequest>
{
    public UpdateHomeContactCtaValidator()
    {
        RuleForEach(x => x.Translations).ChildRules(t =>
        {
            t.RuleFor(x => x.Locale)
                .NotEmpty()
                .Must(l => HomeSectionsConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                .WithMessage("اللغة غير مدعومة.");

            t.RuleFor(x => x.Title)
                .NotEmpty()
                .When(x => x.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
                .WithMessage("العنوان الرئيسي بالعربية مطلوب.");

            t.RuleFor(x => x.Title)
                .MaximumLength(200)
                .WithMessage("العنوان يجب ألا يتجاوز 200 حرف.");

            t.RuleFor(x => x.Intro)
                .MaximumLength(400)
                .WithMessage("النص التعريفي يجب ألا يتجاوز 400 حرف.");
        });

        RuleFor(x => x.Benefits)
            .Must(b => b == null || b.Count <= HomeSectionsConstants.MaxCtaBenefits)
            .WithMessage($"الحد الأقصى للمزايا هو {HomeSectionsConstants.MaxCtaBenefits} عناصر.");

        RuleForEach(x => x.Benefits).ChildRules(b =>
        {
            b.RuleFor(x => x.IconKey)
                .NotEmpty()
                .Must(k => HomeSectionsConstants.AllowedBenefitIconKeys.Contains(k.Trim()))
                .WithMessage("الأيقونة المختارة غير صالحة.");

            b.RuleForEach(x => x.Translations).ChildRules(t =>
            {
                t.RuleFor(x => x.Locale)
                    .NotEmpty()
                    .Must(l => HomeSectionsConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                    .WithMessage("اللغة غير مدعومة.");

                t.RuleFor(x => x.Title)
                    .NotEmpty()
                    .When(x => x.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
                    .WithMessage("عنوان الميزة بالعربية مطلوب.");

                t.RuleFor(x => x.Title)
                    .MaximumLength(150);

                t.RuleFor(x => x.Description)
                    .MaximumLength(300);
            });
        });
    }
}

public class UpdateHomeStatsSectionRequestValidator : AbstractValidator<UpdateHomeStatsSectionRequest>
{
    public UpdateHomeStatsSectionRequestValidator()
    {
        RuleFor(x => x.Items)
            .NotEmpty().WithMessage("يجب إضافة رقم واحد على الأقل.")
            .Must(items => items.Count <= 6).WithMessage("الحد الأقصى للإحصائيات هو 6 عناصر.");

        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(x => x.Value)
                .GreaterThanOrEqualTo(0).WithMessage("القيمة الرقمية يجب أن تكون صفراً أو أكبر.");

            item.RuleFor(x => x.Suffix)
                .MaximumLength(20).WithMessage("اللاحقة (مثل + أو %) يجب ألا تتجاوز 20 حرفاً.");

            item.RuleForEach(x => x.Translations).ChildRules(t =>
            {
                t.RuleFor(x => x.Locale)
                    .NotEmpty()
                    .Must(l => HomeSectionsConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                    .WithMessage("اللغة غير مدعومة.");

                t.RuleFor(x => x.Label)
                    .NotEmpty()
                    .When(x => x.Locale.Equals("ar", StringComparison.OrdinalIgnoreCase))
                    .WithMessage("الوصف بالعربية مطلوب.");

                t.RuleFor(x => x.Label)
                    .MaximumLength(150).WithMessage("الوصف يجب ألا يتجاوز 150 حرفاً.");
            });
        });
    }
}
