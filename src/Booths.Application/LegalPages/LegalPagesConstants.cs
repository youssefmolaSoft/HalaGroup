using System.Globalization;

namespace Booths.Application.LegalPages;

public static class LegalPagesConstants
{
    public const int MinSlugLength = 3;
    public const int MaxSlugLength = 80;
    public const int MinTitleLength = 3;
    public const int MaxTitleLength = 200;
    public const int MaxSeoTitleLength = 70;
    public const int MaxSeoDescriptionLength = 170;
    public const int MinPublishedTextLength = 200;
    public const int MaxContentHtmlLength = 200_000;
    public const int MaxEffectiveDateFutureDays = 30;
    public const int MaxRevisionsPerLocale = 50;
    public const int MaxRequestBodyBytes = 512 * 1024;
    public const string TodoMarker = "[TODO";

    public static readonly IReadOnlyList<string> SupportedLocales = ["ar", "en", "tr"];

    public static readonly IReadOnlyList<string> AllowedTags =
    [
        "h2", "h3", "h4", "p", "ul", "ol", "li", "strong", "em", "u",
        "br", "hr", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "a"
    ];

    /// <summary>
    /// Reserved slugs derived from the actual Next.js top-level app routes
    /// (exhibitions, conferences, about, services, admin, signin, forgot-password, reset-password, accept-invite, sitemap, robots, favicon),
    /// backend API prefixes (api, sectors, venues, visitor-services, pages, auth), and explicit system/legal route names.
    /// </summary>
    public static readonly IReadOnlySet<string> ReservedSlugs = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "admin",
        "api",
        "exhibitions",
        "conferences",
        "sectors",
        "venues",
        "visitor-services",
        "about",
        "services",
        "pages",
        "contact",
        "legal",
        "sitemap",
        "sitemap.xml",
        "robots",
        "robots.txt",
        "favicon",
        "login",
        "signin",
        "signup",
        "register",
        "auth",
        "forgot-password",
        "reset-password",
        "accept-invite",
        "profile",
        "settings",
        "site-content",
        "users",
        "health",
        "swagger",
        "uploads",
        "images",
        "assets",
        "new",
        "edit",
        "preview",
        "by-kind"
    };
}

public static class LegalValidationMessages
{
    private static string Lang =>
        CultureInfo.CurrentUICulture.TwoLetterISOLanguageName.ToLowerInvariant() switch
        {
            "en" => "en",
            "tr" => "tr",
            _ => "ar"
        };

    public static string Msg(string ar, string en, string tr) => Lang switch
    {
        "en" => en,
        "tr" => tr,
        _ => ar
    };

    public static string ValidationFailedTitle() => Msg("فشل التحقق من البيانات.", "Validation Failed.", "Doğrulama başarısız oldu.");

    public static string SlugRequired() => Msg(
        "الرابط (Slug) مطلوب.",
        "Slug is required.",
        "URL kısaltması (slug) zorunludur.");

    public static string SlugLength() => Msg(
        $"الرابط يجب أن يكون بين {LegalPagesConstants.MinSlugLength} و{LegalPagesConstants.MaxSlugLength} حرفاً.",
        $"Slug must be between {LegalPagesConstants.MinSlugLength} and {LegalPagesConstants.MaxSlugLength} characters.",
        $"URL kısaltması {LegalPagesConstants.MinSlugLength} ile {LegalPagesConstants.MaxSlugLength} karakter arasında olmalıdır.");

    public static string SlugFormat() => Msg(
        "الرابط يجب أن يحتوي على حروف إنجليزية صغيرة وأرقام وشرطات (-) فقط دون شرطة في البداية أو النهاية.",
        "Slug must contain only lowercase letters, numbers, and single hyphens.",
        "URL kısaltması yalnızca küçük harfler, rakamlar ve tekli tire (-) içerebilir.");

    public static string SlugReserved() => Msg(
        "هذا الرابط محجوز لمسارات النظام ولا يمكن استخدامه.",
        "This slug is reserved by the application and cannot be used.",
        "Bu URL kısaltması sistem yolları için ayrılmıştır ve kullanılamaz.");

    public static string SlugDuplicate() => Msg(
        "الرابط (Slug) مستخدم بالفعل في صفحة قانونية أخرى.",
        "This slug is already used by another legal page.",
        "Bu URL kısaltması başka bir yasal sayfa tarafından zaten kullanılıyor.");

    public static string SlugLockedAfterPublish() => Msg(
        "لا يمكن تعديل الرابط (Slug) بعد أول نشر للصفحة حفاظاً على استقرار الروابط.",
        "Slug cannot be changed after the page has been published for the first time.",
        "Sayfa ilk kez yayınlandıktan sonra URL kısaltması değiştirilemez.");

    public static string KindInvalid() => Msg(
        "نوع الصفحة القانونية غير صالح.",
        "Invalid legal page kind.",
        "Geçersiz yasal sayfa türü.");

    public static string DuplicateSystemKind() => Msg(
        "يوجد بالفعل صفحة من هذا النوع النظامي (يمكن إنشاء صفحة واحدة فقط لكل نوع).",
        "A page for this system kind already exists (only one is allowed per system kind).",
        "Bu sistem türü için zaten bir sayfa mevcut (tür başına yalnızca bir sayfa oluşturulabilir).");

    public static string KindImmutable() => Msg(
        "لا يمكن تغيير نوع الصفحة القانونية بعد إنشائها.",
        "Legal page kind cannot be changed after creation.",
        "Yasal sayfa türü oluşturulduktan sonra değiştirilemez.");

    public static string CustomCannotDuplicateSystemKind() => Msg(
        "لا يمكن إنشاء صفحة نظامية أخرى عبر هذه العملية؛ استخدم الصفحة النظامية الموجودة.",
        "Another system legal page of this kind cannot be created; edit the existing system page.",
        "Bu sistem türünden yeni bir sayfa oluşturulamaz; mevcut sistem sayfasını düzenleyin.");

    public static string SystemPageCannotDelete() => Msg(
        "لا يمكن حذف الصفحات النظامية الأساسية؛ يمكنك إلغاء نشرها فقط.",
        "System legal pages cannot be deleted; you can only unpublish them.",
        "Sistem yasal sayfaları silinemez; yalnızca yayından kaldırabilirsiniz.");

    public static string CannotPublishUnpublishedForbidden() => Msg(
        "ليس لديك صلاحية نشر أو تعديل صفحات منشورة.",
        "You do not have permission to publish or modify published legal pages.",
        "Yasal sayfaları yayınlama veya yayınlanmış sayfaları düzenleme yetkiniz yok.");

    public static string EffectiveDateTooFarInFuture() => Msg(
        $"تاريخ السريان لا يمكن أن يتجاوز {LegalPagesConstants.MaxEffectiveDateFutureDays} يوماً في المستقبل.",
        $"Effective date cannot be more than {LegalPagesConstants.MaxEffectiveDateFutureDays} days in the future.",
        $"Yürürlük tarihi gelecekte {LegalPagesConstants.MaxEffectiveDateFutureDays} günden fazla olamaz.");

    public static string UnsupportedLocale() => Msg(
        "اللغة غير مدعومة (المدعوم: ar, en, tr).",
        "Unsupported locale (supported: ar, en, tr).",
        "Desteklenmeyen dil (desteklenen: ar, en, tr).");

    public static string TitleRequiredForLocale(string locale) => Msg(
        $"العنوان مطلوب للغة ({locale.ToUpperInvariant()}).",
        $"Title is required for locale ({locale.ToUpperInvariant()}).",
        $"Başlık ({locale.ToUpperInvariant()}) dili için zorunludur.");

    public static string TitleLength() => Msg(
        $"العنوان يجب أن يكون بين {LegalPagesConstants.MinTitleLength} و{LegalPagesConstants.MaxTitleLength} حرفاً.",
        $"Title must be between {LegalPagesConstants.MinTitleLength} and {LegalPagesConstants.MaxTitleLength} characters.",
        $"Başlık {LegalPagesConstants.MinTitleLength} ile {LegalPagesConstants.MaxTitleLength} karakter arasında olmalıdır.");

    public static string ControlCharsNotAllowed() => Msg(
        "النص يحتوي على أحرف تحكم غير مسموح بها.",
        "Text contains disallowed control characters.",
        "Metin izin verilmeyen kontrol karakterleri içeriyor.");

    public static string ContentHtmlTooLong() => Msg(
        $"حجم المحتوى يتجاوز الحد الأقصى ({LegalPagesConstants.MaxContentHtmlLength} حرف HTML).",
        $"Content exceeds the maximum allowed size ({LegalPagesConstants.MaxContentHtmlLength} HTML characters).",
        $"İçerik izin verilen maksimum boyutu aşıyor ({LegalPagesConstants.MaxContentHtmlLength} HTML karakteri).");

    public static string ContentEmptyAfterSanitization() => Msg(
        "المحتوى أصبح فارغاً بعد إزالة الوسوم والروابط غير المسموح بها. يرجى إدخال نص قانوني صالح.",
        "Content became empty after removing disallowed HTML tags or unsafe links. Please enter valid content.",
        "İzin verilmeyen HTML etiketleri veya güvensiz bağlantılar temizlendikten sonra içerik boş kaldı. Lütfen geçerli içerik girin.");

    public static string SeoTitleMax() => Msg(
        $"عنوان SEO يجب ألا يتجاوز {LegalPagesConstants.MaxSeoTitleLength} حرفاً.",
        $"SEO title must not exceed {LegalPagesConstants.MaxSeoTitleLength} characters.",
        $"SEO başlığı {LegalPagesConstants.MaxSeoTitleLength} karakteri geçmemelidir.");

    public static string SeoDescriptionMax() => Msg(
        $"وصف SEO يجب ألا يتجاوز {LegalPagesConstants.MaxSeoDescriptionLength} حرفاً.",
        $"SEO description must not exceed {LegalPagesConstants.MaxSeoDescriptionLength} characters.",
        $"SEO açıklaması {LegalPagesConstants.MaxSeoDescriptionLength} karakteri geçmemelidir.");

    public static string TodoPlaceholderInTitle(string locale) => Msg(
        $"لا يمكن النشر بينما عنوان اللغة ({locale.ToUpperInvariant()}) ما زال يحتوي على [TODO.",
        $"Cannot publish while the {locale.ToUpperInvariant()} title still contains a [TODO placeholder.",
        $"({locale.ToUpperInvariant()}) başlığı hala [TODO yer tutucusu içerirken yayınlanamaz.");

    public static string TodoPlaceholderInContent(string locale) => Msg(
        $"لا يمكن النشر بينما محتوى اللغة ({locale.ToUpperInvariant()}) ما زال يحتوي على [TODO.",
        $"Cannot publish while the {locale.ToUpperInvariant()} content still contains a [TODO placeholder.",
        $"({locale.ToUpperInvariant()}) içeriği hala [TODO yer tutucusu içerirken yayınlanamaz.");

    public static string ContentRequiredForPublish(string locale) => Msg(
        $"المحتوى القانوني للغة ({locale.ToUpperInvariant()}) مطلوب ولا يمكن نشر صفحة فارغة.",
        $"Legal content for {locale.ToUpperInvariant()} is required before publishing.",
        $"Yayınlamadan önce ({locale.ToUpperInvariant()}) dili için yasal içerik zorunludur.");

    public static string ContentTooShortForPublish(string locale) => Msg(
        $"المحتوى للغة ({locale.ToUpperInvariant()}) قصير جداً؛ الحد الأدنى المطلوب للنشر هو {LegalPagesConstants.MinPublishedTextLength} حرف نصي.",
        $"Content for {locale.ToUpperInvariant()} is too short; at least {LegalPagesConstants.MinPublishedTextLength} plain-text characters are required to publish.",
        $"({locale.ToUpperInvariant()}) içeriği çok kısa; yayınlamak için en az {LegalPagesConstants.MinPublishedTextLength} düz metin karakteri gerekir.");

    public static string UnpublishPrivacyWarning() => Msg(
        "تحذير: التسجيل عبر واتساب مفعّل حالياً في المعارض/المؤتمرات المنشورة، وإلغاء نشر صفحة الخصوصية أو KVKK سيؤدي لظهور نص الموافقة بدون رابط فعال. أكّد المتابعة لإلغاء النشر.",
        "Warning: WhatsApp registration is currently active on published events. Unpublishing the Privacy or KVKK page will show the consent notice without a clickable link. Confirm to proceed.",
        "Uyarı: Yayınlanmış etkinliklerde WhatsApp kaydı şu anda etkin. Gizlilik veya KVKK sayfasını yayından kaldırmak onay metnini bağlantısız gösterir. Devam etmek için onaylayın.");

    public static string ConcurrencyConflict() => Msg(
        "قام مستخدم آخر بتعديل هذه الصفحة القانونية قبلك. يمكنك إعادة تحميل النسخة الأحدث مع الاحتفاظ بمسودتك.",
        "This legal page was modified by another user. Reload the latest version while keeping your draft.",
        "Bu yasal sayfa başka bir kullanıcı tarafından güncellendi. Taslağınızı koruyarak en son sürümü yeniden yükleyin.");

    public static string NotFound() => Msg(
        "الصفحة القانونية غير موجودة.",
        "Legal page not found.",
        "Yasal sayfa bulunamadı.");
}
