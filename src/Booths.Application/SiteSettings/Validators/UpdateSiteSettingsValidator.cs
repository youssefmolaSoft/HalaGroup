using System.Text.RegularExpressions;
using Booths.Application.Common.Helpers;
using Booths.Application.SiteSettings.Dtos;
using Booths.Application.SiteSettings.Helpers;
using FluentValidation;

namespace Booths.Application.SiteSettings.Validators;

public partial class UpdateSiteSettingsValidator : AbstractValidator<UpdateSiteSettingsRequest>
{
    [GeneratedRegex("<[^>]+>")]
    private static partial Regex HtmlTagRegex();

    private static bool IsSingleLinePlainText(string? value)
    {
        if (string.IsNullOrEmpty(value)) return true;
        if (value.Contains('\r') || value.Contains('\n')) return false;
        return !HtmlTagRegex().IsMatch(value);
    }

    private static bool DoesNotContainTodo(string? value)
        => string.IsNullOrEmpty(value) || !value.Contains("[TODO", StringComparison.OrdinalIgnoreCase);

    private static bool IsValidOgImageUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return true;
        var trimmed = value.Trim();
        if (trimmed.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase) ||
            trimmed.StartsWith("/images/", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }
        return Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) &&
               string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase);
    }

    public UpdateSiteSettingsValidator()
    {
        RuleFor(x => x.Phone)
            .MaximumLength(20)
            .Must(PhoneHelper.IsValidInternationalPhone)
            .WithMessage("صيغة رقم الهاتف الدولي غير صالحة (مثال: +905551234567).");

        RuleFor(x => x.WhatsAppNumber)
            .MaximumLength(20)
            .Must(PhoneHelper.IsValidInternationalPhone)
            .WithMessage("صيغة رقم الواتساب الدولي غير صالحة (مثال: +905551234567).");

        RuleFor(x => x.Email)
            .MaximumLength(254)
            .EmailAddress()
            .When(x => !string.IsNullOrWhiteSpace(x.Email))
            .WithMessage("صيغة البريد الإلكتروني غير صالحة.");

        RuleForEach(x => x.Translations).ChildRules(t =>
        {
            t.RuleFor(x => x.Locale)
                .NotEmpty()
                .Must(l => SiteSettingsConstants.SupportedLocales.Contains(l.Trim().ToLowerInvariant()))
                .WithMessage("اللغة غير مدعومة.");

            t.RuleFor(x => x.Address)
                .MaximumLength(300)
                .WithMessage("العنوان يجب ألا يتجاوز 300 حرف.");

            t.RuleFor(x => x.WhatsAppNote)
                .MaximumLength(100)
                .WithMessage("ملاحظة الواتساب يجب ألا تتجاوز 100 حرف.");

            t.RuleFor(x => x.HomeSeoTitle)
                .NotEmpty()
                .When(x => x.Locale.Trim().Equals("ar", StringComparison.OrdinalIgnoreCase) && x.HomeSeoTitle != null)
                .WithMessage("عنوان SEO للغة العربية مطلوب.");

            t.RuleFor(x => x.HomeSeoTitle)
                .MaximumLength(SiteSettingsConstants.MaxHomeSeoTitleLength)
                .Must(IsSingleLinePlainText).WithMessage("عنوان SEO يجب أن يكون سطراً واحداً بدون وسوم HTML.")
                .Must(DoesNotContainTodo).WithMessage("عنوان SEO لا يمكن أن يحتوي على [TODO.")
                .When(x => x.HomeSeoTitle != null);

            t.RuleFor(x => x.HomeSeoDescription)
                .NotEmpty()
                .When(x => x.Locale.Trim().Equals("ar", StringComparison.OrdinalIgnoreCase) && x.HomeSeoDescription != null)
                .WithMessage("وصف SEO للغة العربية مطلوب.");

            t.RuleFor(x => x.HomeSeoDescription)
                .MaximumLength(SiteSettingsConstants.MaxHomeSeoDescriptionLength)
                .Must(IsSingleLinePlainText).WithMessage("وصف SEO يجب أن يكون سطراً واحداً بدون وسوم HTML.")
                .Must(DoesNotContainTodo).WithMessage("وصف SEO لا يمكن أن يحتوي على [TODO.")
                .When(x => x.HomeSeoDescription != null);

            t.RuleFor(x => x.HomeOgImageUrl)
                .MaximumLength(SiteSettingsConstants.MaxHomeOgImageUrlLength)
                .Must(IsValidOgImageUrl).WithMessage("رابط صورة المشاركة غير صالح.")
                .When(x => !string.IsNullOrWhiteSpace(x.HomeOgImageUrl));
        });

        RuleFor(x => x.SocialLinks)
            .Must(links => links == null || links.Count <= SiteSettingsConstants.MaxSocialLinks)
            .WithMessage($"الحد الأقصى لروابط التواصل هو {SiteSettingsConstants.MaxSocialLinks} روابط.");

        RuleFor(x => x.SocialLinks)
            .Must(links =>
            {
                if (links == null) return true;
                var distinctCount = links.Select(l => l.Platform).Distinct().Count();
                return distinctCount == links.Count;
            })
            .WithMessage("يُسمح برابط واحد فقط لكل منصة تواصل.");

        RuleForEach(x => x.SocialLinks).ChildRules(link =>
        {
            link.RuleFor(x => x.Platform)
                .IsInEnum()
                .WithMessage("منصة التواصل المختارة غير صالحة.");

            link.RuleFor(x => x.Url)
                .NotEmpty().WithMessage("الرابط مطلوب.")
                .MaximumLength(500).WithMessage("الرابط يجب ألا يتجاوز 500 حرف.")
                .Custom((url, context) =>
                {
                    if (!SocialUrlValidator.TryValidateForPlatform(context.InstanceToValidate.Platform, url, out var reason))
                    {
                        context.AddFailure(reason ?? "الرابط غير صالح.");
                    }
                });
        });
    }
}
