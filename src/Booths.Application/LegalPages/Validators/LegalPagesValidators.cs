using System.Text.RegularExpressions;
using Booths.Application.LegalPages.Dtos;
using Booths.Application.LegalPages.Interfaces;
using Booths.Domain.Enums;
using FluentValidation;

namespace Booths.Application.LegalPages.Validators;

public partial class SaveLegalPageRequestValidator : AbstractValidator<SaveLegalPageRequest>
{
    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex SlugFormatRegex();

    public SaveLegalPageRequestValidator(ILegalPageHtmlSanitizer sanitizer)
    {
        RuleFor(x => x.Kind)
            .Must(k => Enum.IsDefined(typeof(LegalPageKind), k))
            .WithMessage(_ => LegalValidationMessages.KindInvalid());

        RuleFor(x => x.Slug)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
                .WithMessage(_ => LegalValidationMessages.SlugRequired())
            .Must(s =>
            {
                var trimmed = s.Trim();
                return trimmed.Length >= LegalPagesConstants.MinSlugLength &&
                       trimmed.Length <= LegalPagesConstants.MaxSlugLength;
            })
                .WithMessage(_ => LegalValidationMessages.SlugLength())
            .Must(s => SlugFormatRegex().IsMatch(s.Trim().ToLowerInvariant()))
                .WithMessage(_ => LegalValidationMessages.SlugFormat())
            .Must(s => !LegalPagesConstants.ReservedSlugs.Contains(s.Trim().ToLowerInvariant()))
                .WithMessage(_ => LegalValidationMessages.SlugReserved());

        RuleFor(x => x.EffectiveDate)
            .Must(d => !d.HasValue || d.Value <= DateOnly.FromDateTime(DateTime.UtcNow).AddDays(LegalPagesConstants.MaxEffectiveDateFutureDays))
            .WithMessage(_ => LegalValidationMessages.EffectiveDateTooFarInFuture());

        RuleFor(x => x.Translations)
            .Custom((translations, context) => ValidateTranslations(translations, sanitizer, context));
    }

    private static void ValidateTranslations(
        List<AdminLegalPageTranslationDto>? translations,
        ILegalPageHtmlSanitizer sanitizer,
        ValidationContext<SaveLegalPageRequest> context)
    {
        var req = context.InstanceToValidate;
        var list = translations ?? new List<AdminLegalPageTranslationDto>();
        var seenLocales = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var tr in list)
        {
            var loc = (tr.Locale ?? string.Empty).Trim().ToLowerInvariant();
            if (!LegalPagesConstants.SupportedLocales.Contains(loc))
            {
                context.AddFailure("translations", LegalValidationMessages.UnsupportedLocale());
                continue;
            }

            if (!seenLocales.Add(loc))
            {
                continue;
            }

            var prefix = $"translations[{loc}]";
            var title = (tr.Title ?? string.Empty).Trim();
            var sanitization = sanitizer.SanitizeAndInspect(tr.ContentHtml);

            if (sanitization.BecameEmptyAfterSanitization)
            {
                context.AddFailure($"{prefix}.contentHtml", LegalValidationMessages.ContentEmptyAfterSanitization());
            }

            if (sanitization.SanitizedHtml != null &&
                sanitization.SanitizedHtml.Length > LegalPagesConstants.MaxContentHtmlLength)
            {
                context.AddFailure($"{prefix}.contentHtml", LegalValidationMessages.ContentHtmlTooLong());
            }

            if (HasControlChars(title))
            {
                context.AddFailure($"{prefix}.title", LegalValidationMessages.ControlCharsNotAllowed());
            }

            var seoTitle = (tr.SeoTitle ?? string.Empty).Trim();
            if (HasControlChars(seoTitle))
            {
                context.AddFailure($"{prefix}.seoTitle", LegalValidationMessages.ControlCharsNotAllowed());
            }
            else if (seoTitle.Length > LegalPagesConstants.MaxSeoTitleLength)
            {
                context.AddFailure($"{prefix}.seoTitle", LegalValidationMessages.SeoTitleMax());
            }

            var seoDesc = (tr.SeoDescription ?? string.Empty).Trim();
            if (HasControlChars(seoDesc))
            {
                context.AddFailure($"{prefix}.seoDescription", LegalValidationMessages.ControlCharsNotAllowed());
            }
            else if (seoDesc.Length > LegalPagesConstants.MaxSeoDescriptionLength)
            {
                context.AddFailure($"{prefix}.seoDescription", LegalValidationMessages.SeoDescriptionMax());
            }

            var hasContent = !string.IsNullOrWhiteSpace(sanitization.PlainText) || sanitization.BecameEmptyAfterSanitization;
            var isArabic = loc == "ar";

            if (isArabic || hasContent || !string.IsNullOrWhiteSpace(title))
            {
                if (string.IsNullOrWhiteSpace(title))
                {
                    context.AddFailure($"{prefix}.title", LegalValidationMessages.TitleRequiredForLocale(loc));
                }
                else if (title.Length < LegalPagesConstants.MinTitleLength || title.Length > LegalPagesConstants.MaxTitleLength)
                {
                    context.AddFailure($"{prefix}.title", LegalValidationMessages.TitleLength());
                }
            }

            if (req.IsPublished)
            {
                ValidatePublishForLocale(loc, title, sanitization, context, prefix);
            }
        }

        if (req.IsPublished && !seenLocales.Contains("ar"))
        {
            context.AddFailure("translations[ar].title", LegalValidationMessages.TitleRequiredForLocale("ar"));
            context.AddFailure("translations[ar].contentHtml", LegalValidationMessages.ContentRequiredForPublish("ar"));
        }
    }

    public static void ValidatePublishForLocale<T>(
        string loc,
        string title,
        LegalSanitizationResult sanitization,
        ValidationContext<T> context,
        string prefix)
    {
        var isArabic = loc == "ar";
        var hasTitle = !string.IsNullOrWhiteSpace(title);
        var hasContent = !string.IsNullOrWhiteSpace(sanitization.PlainText) || sanitization.BecameEmptyAfterSanitization;

        if (!isArabic && !hasTitle && !hasContent)
        {
            return; // Optional locales (en, tr) may be completely empty when publishing
        }

        if (title.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase))
        {
            context.AddFailure($"{prefix}.title", LegalValidationMessages.TodoPlaceholderInTitle(loc));
        }

        if (sanitization.BecameEmptyAfterSanitization)
        {
            return; // Already reported
        }

        if (string.IsNullOrWhiteSpace(sanitization.PlainText))
        {
            context.AddFailure($"{prefix}.contentHtml", LegalValidationMessages.ContentRequiredForPublish(loc));
            return;
        }

        if ((sanitization.SanitizedHtml ?? string.Empty).Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase) ||
            sanitization.PlainText.Contains(LegalPagesConstants.TodoMarker, StringComparison.OrdinalIgnoreCase))
        {
            context.AddFailure($"{prefix}.contentHtml", LegalValidationMessages.TodoPlaceholderInContent(loc));
        }

        if (sanitization.PlainText.Length < LegalPagesConstants.MinPublishedTextLength)
        {
            context.AddFailure($"{prefix}.contentHtml", LegalValidationMessages.ContentTooShortForPublish(loc));
        }
    }

    private static bool HasControlChars(string value) =>
        value.Any(c => char.IsControl(c));
}

public class PublishLegalPageRequestValidator : AbstractValidator<PublishLegalPageRequest>
{
    public PublishLegalPageRequestValidator()
    {
        RuleFor(x => x.EffectiveDate)
            .Must(d => !d.HasValue || d.Value <= DateOnly.FromDateTime(DateTime.UtcNow).AddDays(LegalPagesConstants.MaxEffectiveDateFutureDays))
            .WithMessage(_ => LegalValidationMessages.EffectiveDateTooFarInFuture());
    }
}
