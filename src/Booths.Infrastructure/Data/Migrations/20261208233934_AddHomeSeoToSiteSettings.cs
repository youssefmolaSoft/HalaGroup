using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddHomeSeoToSiteSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "HomeOgImageHeight",
                table: "SiteSettingsTranslations",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HomeOgImageUrl",
                table: "SiteSettingsTranslations",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "HomeOgImageWidth",
                table: "SiteSettingsTranslations",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HomeSeoDescription",
                table: "SiteSettingsTranslations",
                type: "nvarchar(170)",
                maxLength: 170,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HomeSeoTitle",
                table: "SiteSettingsTranslations",
                type: "nvarchar(70)",
                maxLength: 70,
                nullable: true);

            migrationBuilder.UpdateData(
                table: "SiteSettingsTranslations",
                keyColumn: "Id",
                keyValue: new Guid("bbbb0001-0000-0000-0000-000000000011"),
                columns: new[] { "HomeOgImageHeight", "HomeOgImageUrl", "HomeOgImageWidth", "HomeSeoDescription", "HomeSeoTitle" },
                values: new object[] { null, null, null, "هلا جروب شركة متخصصة في تنظيم المعارض والمؤتمرات الدولية في تركيا والمنطقة العربية: حجز وتصميم الأجنحة، الوفود التجارية، ولقاءات الأعمال B2B.", "هلا جروب | بوابتك إلى أهم المعارض والمؤتمرات الدولية في تركيا" });

            migrationBuilder.UpdateData(
                table: "SiteSettingsTranslations",
                keyColumn: "Id",
                keyValue: new Guid("bbbb0001-0000-0000-0000-000000000012"),
                columns: new[] { "HomeOgImageHeight", "HomeOgImageUrl", "HomeOgImageWidth", "HomeSeoDescription", "HomeSeoTitle" },
                values: new object[] { null, null, null, "Hala Group organizes international exhibitions and conferences in Turkey and the Arab region, from booth design and booking to trade delegations and B2B matchmaking.", "Hala Group | International Exhibitions & Conferences in Turkey" });

            migrationBuilder.UpdateData(
                table: "SiteSettingsTranslations",
                keyColumn: "Id",
                keyValue: new Guid("bbbb0001-0000-0000-0000-000000000013"),
                columns: new[] { "HomeOgImageHeight", "HomeOgImageUrl", "HomeOgImageWidth", "HomeSeoDescription", "HomeSeoTitle" },
                values: new object[] { null, null, null, "Hala Group, Türkiye ve Arap bölgesinde uluslararası fuar ve konferans organizasyonları, stant tasarımı, ticari heyetler ve B2B iş görüşmeleri sunar.", "Hala Group | Türkiye'deki Uluslararası Fuarlar ve Konferanslar" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HomeOgImageHeight",
                table: "SiteSettingsTranslations");

            migrationBuilder.DropColumn(
                name: "HomeOgImageUrl",
                table: "SiteSettingsTranslations");

            migrationBuilder.DropColumn(
                name: "HomeOgImageWidth",
                table: "SiteSettingsTranslations");

            migrationBuilder.DropColumn(
                name: "HomeSeoDescription",
                table: "SiteSettingsTranslations");

            migrationBuilder.DropColumn(
                name: "HomeSeoTitle",
                table: "SiteSettingsTranslations");
        }
    }
}
