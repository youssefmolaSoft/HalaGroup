using Booths.Application.AboutPage.Dtos;
using FluentValidation;

namespace Booths.Application.AboutPage.Validators;

public class UpdateAboutPageValidator : AbstractValidator<UpdateAboutPageRequest>
{
    public UpdateAboutPageValidator()
    {
        RuleFor(x => x.HeroImageUrl).MaximumLength(500);
        RuleFor(x => x.HeroThumbUrl).MaximumLength(500);
        RuleFor(x => x.StoryImageUrl).MaximumLength(500);
        RuleFor(x => x.StoryThumbUrl).MaximumLength(500);

        RuleFor(x => x.Translations)
            .NotNull().WithMessage("الترجمات مطلوبة.");

        RuleForEach(x => x.Translations).ChildRules(t =>
        {
            t.RuleFor(x => x.Locale)
                .NotEmpty()
                .Must(l => AboutPageConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                .WithMessage("اللغة غير مدعومة.");

            t.RuleFor(x => x.Title).MaximumLength(200);
            t.RuleFor(x => x.Subtitle).MaximumLength(500);
            t.RuleFor(x => x.Story).MaximumLength(20000);
            t.RuleFor(x => x.Vision).MaximumLength(1000);
            t.RuleFor(x => x.Mission).MaximumLength(1000);
            t.RuleFor(x => x.SeoTitle).MaximumLength(200);
            t.RuleFor(x => x.SeoDescription).MaximumLength(500);
        });

        RuleFor(x => x.Values)
            .Must(v => v == null || v.Count <= AboutPageConstants.MaxValues)
            .WithMessage($"الحد الأقصى لعدد القيم هو {AboutPageConstants.MaxValues} قيم.");

        RuleForEach(x => x.Values).ChildRules(v =>
        {
            v.RuleFor(x => x.IconKey)
                .NotEmpty()
                .Must(k => AboutPageConstants.AllowedIconKeys.Contains(k.Trim().ToLowerInvariant()))
                .WithMessage("مفتاح الأيقونة غير صالح.");

            v.RuleForEach(x => x.Translations).ChildRules(vt =>
            {
                vt.RuleFor(x => x.Locale)
                    .NotEmpty()
                    .Must(l => AboutPageConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()));
                vt.RuleFor(x => x.Title).MaximumLength(150);
                vt.RuleFor(x => x.Description).MaximumLength(500);
            });
        });

        RuleFor(x => x.Gallery)
            .Must(g => g == null || g.Count <= AboutPageConstants.MaxGalleryImages)
            .WithMessage($"الحد الأقصى لعدد صور المعرض هو {AboutPageConstants.MaxGalleryImages} صورة.");

        RuleForEach(x => x.Gallery).ChildRules(img =>
        {
            img.RuleFor(x => x.ImageUrl).NotEmpty().MaximumLength(500);
            img.RuleFor(x => x.ThumbUrl).NotEmpty().MaximumLength(500);
            img.RuleFor(x => x.Width).GreaterThanOrEqualTo(0);
            img.RuleFor(x => x.Height).GreaterThanOrEqualTo(0);

            img.RuleForEach(x => x.Translations).ChildRules(it =>
            {
                it.RuleFor(x => x.Locale)
                    .NotEmpty()
                    .Must(l => AboutPageConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()));
                it.RuleFor(x => x.Caption).MaximumLength(300);
                it.RuleFor(x => x.AltText).MaximumLength(300);
            });
        });
    }
}
