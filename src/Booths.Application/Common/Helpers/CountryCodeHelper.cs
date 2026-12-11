using Booths.Domain.Entities;

namespace Booths.Application.Common.Helpers;

public static class CountryCodeHelper
{
    private static readonly Dictionary<string, string> NameToIso2 = new(StringComparer.OrdinalIgnoreCase)
    {
        // Turkey
        ["turkey"] = "TR",
        ["türkiye"] = "TR",
        ["turkiye"] = "TR",
        ["تركيا"] = "TR",
        ["الجمهورية التركية"] = "TR",

        // Saudi Arabia
        ["saudi arabia"] = "SA",
        ["kingdom of saudi arabia"] = "SA",
        ["ksa"] = "SA",
        ["suudi arabistan"] = "SA",
        ["السعودية"] = "SA",
        ["المملكة العربية السعودية"] = "SA",

        // United Arab Emirates
        ["united arab emirates"] = "AE",
        ["uae"] = "AE",
        ["birleşik arap emirlikleri"] = "AE",
        ["bae"] = "AE",
        ["الإمارات"] = "AE",
        ["الامارات"] = "AE",
        ["الإمارات العربية المتحدة"] = "AE",
        ["الامارات العربية المتحدة"] = "AE",

        // Egypt
        ["egypt"] = "EG",
        ["mısır"] = "EG",
        ["misir"] = "EG",
        ["مصر"] = "EG",
        ["جمهورية مصر العربية"] = "EG",

        // Qatar
        ["qatar"] = "QA",
        ["katar"] = "QA",
        ["قطر"] = "QA",

        // Kuwait
        ["kuwait"] = "KW",
        ["kuveyt"] = "KW",
        ["الكويت"] = "KW",

        // Bahrain
        ["bahrain"] = "BH",
        ["bahreyn"] = "BH",
        ["البحرين"] = "BH",

        // Oman
        ["oman"] = "OM",
        ["umman"] = "OM",
        ["عمان"] = "OM",
        ["سلطنة عمان"] = "OM",

        // Jordan
        ["jordan"] = "JO",
        ["ürdün"] = "JO",
        ["urdun"] = "JO",
        ["الأردن"] = "JO",
        ["الاردن"] = "JO",

        // Lebanon
        ["lebanon"] = "LB",
        ["lübnan"] = "LB",
        ["لبنان"] = "LB",

        // Iraq
        ["iraq"] = "IQ",
        ["ırak"] = "IQ",
        ["irak"] = "IQ",
        ["العراق"] = "IQ",

        // Morocco
        ["morocco"] = "MA",
        ["fas"] = "MA",
        ["المغرب"] = "MA",

        // Tunisia
        ["tunisia"] = "TN",
        ["tunus"] = "TN",
        ["تونس"] = "TN",

        // Algeria
        ["algeria"] = "DZ",
        ["cezayir"] = "DZ",
        ["الجزائر"] = "DZ",

        // Germany
        ["germany"] = "DE",
        ["almanya"] = "DE",
        ["ألمانيا"] = "DE",
        ["المانيا"] = "DE",

        // United Kingdom
        ["united kingdom"] = "GB",
        ["uk"] = "GB",
        ["great britain"] = "GB",
        ["england"] = "GB",
        ["ingiltere"] = "GB",
        ["birleşik krallık"] = "GB",
        ["المملكة المتحدة"] = "GB",
        ["بريطانيا"] = "GB",

        // United States
        ["united states"] = "US",
        ["united states of america"] = "US",
        ["usa"] = "US",
        ["abd"] = "US",
        ["ameri̇ka"] = "US",
        ["الولايات المتحدة"] = "US",
        ["أمريكا"] = "US",
        ["امريكا"] = "US",

        // France
        ["france"] = "FR",
        ["fransa"] = "FR",
        ["فرنسا"] = "FR",

        // Italy
        ["italy"] = "IT",
        ["italya"] = "IT",
        ["إيطاليا"] = "IT",
        ["ايطاليا"] = "IT",

        // Spain
        ["spain"] = "ES",
        ["ispanya"] = "ES",
        ["إسبانيا"] = "ES",
        ["اسبانيا"] = "ES",

        // China
        ["china"] = "CN",
        ["çin"] = "CN",
        ["الصين"] = "CN",

        // Malaysia
        ["malaysia"] = "MY",
        ["malezya"] = "MY",
        ["ماليزيا"] = "MY",

        // Indonesia
        ["indonesia"] = "ID",
        ["endonezya"] = "ID",
        ["إندونيسيا"] = "ID",
        ["اندونيسيا"] = "ID",

        // India
        ["india"] = "IN",
        ["hindistan"] = "IN",
        ["الهند"] = "IN",

        // Azerbaijan
        ["azerbaijan"] = "AZ",
        ["azerbaycan"] = "AZ",
        ["أذربيجان"] = "AZ",
        ["اذربيجان"] = "AZ",
    };

    public static string? ResolveIso2(IEnumerable<VenueTranslation>? translations)
    {
        if (translations == null) return null;

        // Check English first, then any stored translation
        var ordered = translations
            .OrderBy(t => t.Locale.Equals("en", StringComparison.OrdinalIgnoreCase) ? 0 : 1);

        foreach (var trans in ordered)
        {
            if (string.IsNullOrWhiteSpace(trans.Country)) continue;
            var key = trans.Country.Trim();
            if (NameToIso2.TryGetValue(key, out var code))
            {
                return code;
            }
        }

        return null;
    }
}
