using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class UpdateHomeSeoDefaults : Migration
    {
        private const string ArId = "bbbb0001-0000-0000-0000-000000000011";
        private const string EnId = "bbbb0001-0000-0000-0000-000000000012";
        private const string TrId = "bbbb0001-0000-0000-0000-000000000013";

        private const string OldArTitle = "هلا جروب | بوابتك إلى أهم المعارض والمؤتمرات الدولية في تركيا";
        private const string OldArDesc = "هلا جروب شركة متخصصة في تنظيم المعارض والمؤتمرات الدولية في تركيا والمنطقة العربية: حجز وتصميم الأجنحة، الوفود التجارية، ولقاءات الأعمال B2B.";
        private const string NewArTitle = "هلا جروب | تنظيم المعارض والمؤتمرات الدولية في تركيا";
        private const string NewArDesc = "تصفح المعارض والمؤتمرات القادمة مع هلا جروب في تركيا والمنطقة العربية، وتعرف على خدمات تنظيم الأجنحة والفعاليات والتواصل المباشر.";

        private const string OldEnTitle = "Hala Group | International Exhibitions & Conferences in Turkey";
        private const string OldEnDesc = "Hala Group organizes international exhibitions and conferences in Turkey and the Arab region, from booth design and booking to trade delegations and B2B matchmaking.";
        private const string NewEnTitle = "Hala Group | International Exhibitions in Turkey";
        private const string NewEnDesc = "Explore upcoming exhibitions and conferences organized by Hala Group in Turkey and the Arab region, discover our services, and contact us.";

        private const string OldTrTitle = "Hala Group | Türkiye'deki Uluslararası Fuarlar ve Konferanslar";
        private const string OldTrDesc = "Hala Group, Türkiye ve Arap bölgesinde uluslararası fuar ve konferans organizasyonları, stant tasarımı, ticari heyetler ve B2B iş görüşmeleri sunar.";
        private const string NewTrTitle = "Hala Group | Türkiye'deki Uluslararası Fuarlar";
        private const string NewTrDesc = "Hala Group ile Türkiye ve Arap bölgesindeki yaklaşan fuar ve konferansları keşfedin, hizmetlerimizi inceleyin ve bizimle iletişime geçin.";

        private static string Escape(string s) => s.Replace("'", "''");

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            ApplyConditionalUpdate(migrationBuilder, "ar", OldArTitle, NewArTitle, OldArDesc, NewArDesc);
            ApplyConditionalUpdate(migrationBuilder, "en", OldEnTitle, NewEnTitle, OldEnDesc, NewEnDesc);
            ApplyConditionalUpdate(migrationBuilder, "tr", OldTrTitle, NewTrTitle, OldTrDesc, NewTrDesc);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            ApplyConditionalUpdate(migrationBuilder, "ar", NewArTitle, OldArTitle, NewArDesc, OldArDesc);
            ApplyConditionalUpdate(migrationBuilder, "en", NewEnTitle, OldEnTitle, NewEnDesc, OldEnDesc);
            ApplyConditionalUpdate(migrationBuilder, "tr", NewTrTitle, OldTrTitle, NewTrDesc, OldTrDesc);
        }

        private static void ApplyConditionalUpdate(
            MigrationBuilder migrationBuilder,
            string locale,
            string expectedCurrentTitle,
            string targetTitle,
            string expectedCurrentDesc,
            string targetDesc)
        {
            var isSqlServer = migrationBuilder.ActiveProvider?.Contains("SqlServer", StringComparison.OrdinalIgnoreCase) == true;
            var n = isSqlServer ? "N" : "";

            migrationBuilder.Sql($@"
UPDATE SiteSettingsTranslations
SET HomeSeoTitle = {n}'{Escape(targetTitle)}'
WHERE Locale = '{locale}'
  AND (HomeSeoTitle IS NULL OR HomeSeoTitle = {n}'{Escape(expectedCurrentTitle)}');");

            migrationBuilder.Sql($@"
UPDATE SiteSettingsTranslations
SET HomeSeoDescription = {n}'{Escape(targetDesc)}'
WHERE Locale = '{locale}'
  AND (HomeSeoDescription IS NULL OR HomeSeoDescription = {n}'{Escape(expectedCurrentDesc)}');");
        }
    }
}
