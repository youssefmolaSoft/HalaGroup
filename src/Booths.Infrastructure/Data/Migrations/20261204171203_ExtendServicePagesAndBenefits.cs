using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class ExtendServicePagesAndBenefits : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CoverImageAlt",
                table: "ServicePageTranslations",
                type: "nvarchar(250)",
                maxLength: 250,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CtaButtonLabel",
                table: "ServicePageTranslations",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CtaText",
                table: "ServicePageTranslations",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CtaTitle",
                table: "ServicePageTranslations",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EmptyText",
                table: "ServicePageTranslations",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EmptyTitle",
                table: "ServicePageTranslations",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExhibitionsSectionTitle",
                table: "ServicePageTranslations",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Intro",
                table: "ServicePageTranslations",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoDescription",
                table: "ServicePageTranslations",
                type: "nvarchar(320)",
                maxLength: 320,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoTitle",
                table: "ServicePageTranslations",
                type: "nvarchar(160)",
                maxLength: 160,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CoverImageHeight",
                table: "ServicePages",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CoverImageThumbUrl",
                table: "ServicePages",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CoverImageUrl",
                table: "ServicePages",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CoverImageWidth",
                table: "ServicePages",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CtaCustomUrl",
                table: "ServicePages",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CtaMode",
                table: "ServicePages",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "SortOrder",
                table: "ServicePages",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "ServicePageBenefits",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ServicePageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    IconKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServicePageBenefits", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ServicePageBenefits_ServicePages_ServicePageId",
                        column: x => x.ServicePageId,
                        principalTable: "ServicePages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ServicePageExhibitions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ServicePageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ExhibitionId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServicePageExhibitions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ServicePageExhibitions_Exhibitions_ExhibitionId",
                        column: x => x.ExhibitionId,
                        principalTable: "Exhibitions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ServicePageExhibitions_ServicePages_ServicePageId",
                        column: x => x.ServicePageId,
                        principalTable: "ServicePages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ServicePageBenefitTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ServicePageBenefitId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServicePageBenefitTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ServicePageBenefitTranslations_ServicePageBenefits_ServicePageBenefitId",
                        column: x => x.ServicePageBenefitId,
                        principalTable: "ServicePageBenefits",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "ServicePageBenefits",
                columns: new[] { "Id", "IconKey", "ServicePageId", "SortOrder" },
                values: new object[,]
                {
                    { new Guid("cccc0050-0000-0000-0000-000000000001"), "handshake", new Guid("cccc0002-0000-0000-0000-000000000001"), 0 },
                    { new Guid("cccc0050-0000-0000-0000-000000000002"), "calendar", new Guid("cccc0002-0000-0000-0000-000000000001"), 1 },
                    { new Guid("cccc0050-0000-0000-0000-000000000003"), "map-pin", new Guid("cccc0002-0000-0000-0000-000000000001"), 2 }
                });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000001"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, "تحدث مع خبرائنا", "نحن متخصصون في تنظيم معارض الأعمال التجارية وربط الشركات ببعضها البعض", "هل تريد تنظيم معرض B2B؟", "نعمل على تنظيم معارض الـ B2B جديدة قريباً", "لا توجد معارض B2B متاحة حالياً", "معارض الـ B2B القادمة", "معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية، حيث تلتقي الشركات لبناء علاقات تجارية مثمرة", "معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية، حيث تلتقي الشركات لبناء علاقات تجارية مثمرة", "معارض الـ B2B | هلا إكسبو" });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000002"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, "[TODO: Talk to our experts]", "[TODO: CTA description]", "[TODO: Want to organize a B2B exhibition?]", "[TODO: We are working on organizing new B2B exhibitions soon]", "[TODO: No B2B exhibitions currently available]", "[TODO: Upcoming B2B Exhibitions]", "[TODO: B2B Exhibitions intro]", "[TODO: B2B Exhibitions SEO description]", "[TODO: B2B Exhibitions]" });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000003"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, "[TODO: Uzmanlarımızla konuşun]", "[TODO: CTA açıklaması]", "[TODO: B2B fuar düzenlemek ister misiniz?]", "[TODO: Yakında yeni B2B fuarlar düzenliyoruz]", "[TODO: Şu anda uygun B2B fuar bulunmamaktadır]", "[TODO: Yaklaşan B2B Fuarlar]", "[TODO: B2B Fuarlar giriş]", "[TODO: B2B Fuarlar SEO açıklaması]", "[TODO: B2B Fuarlar]" });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000011"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000012"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000013"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000021"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000022"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000023"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000031"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000032"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePageTranslations",
                keyColumn: "Id",
                keyValue: new Guid("cccc0020-0000-0000-0000-000000000033"),
                columns: new[] { "CoverImageAlt", "CtaButtonLabel", "CtaText", "CtaTitle", "EmptyText", "EmptyTitle", "ExhibitionsSectionTitle", "Intro", "SeoDescription", "SeoTitle" },
                values: new object[] { null, null, null, null, null, null, null, null, null, null });

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000001"),
                columns: new[] { "CoverImageHeight", "CoverImageThumbUrl", "CoverImageUrl", "CoverImageWidth", "CtaCustomUrl", "CtaMode", "IsPublished", "RowVersion", "SortOrder" },
                values: new object[] { null, null, null, null, null, 0, false, "sp-1-v2", 0 });

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000002"),
                columns: new[] { "CoverImageHeight", "CoverImageThumbUrl", "CoverImageUrl", "CoverImageWidth", "CtaCustomUrl", "CtaMode", "SortOrder" },
                values: new object[] { null, null, null, null, null, 0, 1 });

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000003"),
                columns: new[] { "CoverImageHeight", "CoverImageThumbUrl", "CoverImageUrl", "CoverImageWidth", "CtaCustomUrl", "CtaMode", "SortOrder" },
                values: new object[] { null, null, null, null, null, 0, 2 });

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000004"),
                columns: new[] { "CoverImageHeight", "CoverImageThumbUrl", "CoverImageUrl", "CoverImageWidth", "CtaCustomUrl", "CtaMode", "SortOrder" },
                values: new object[] { null, null, null, null, null, 0, 3 });

            migrationBuilder.InsertData(
                table: "ServicePageBenefitTranslations",
                columns: new[] { "Id", "Description", "Locale", "ServicePageBenefitId", "Title" },
                values: new object[,]
                {
                    { new Guid("cccc0051-0000-0000-0000-000000000001"), "بناء علاقات تجارية طويلة الأمد مع شركاء موثوقين", "ar", new Guid("cccc0050-0000-0000-0000-000000000001"), "شراكات استراتيجية" },
                    { new Guid("cccc0051-0000-0000-0000-000000000002"), "[TODO: Benefit description]", "en", new Guid("cccc0050-0000-0000-0000-000000000001"), "[TODO: Strategic Partnerships]" },
                    { new Guid("cccc0051-0000-0000-0000-000000000003"), "[TODO: Fayda açıklaması]", "tr", new Guid("cccc0050-0000-0000-0000-000000000001"), "[TODO: Stratejik Ortaklıklar]" },
                    { new Guid("cccc0051-0000-0000-0000-000000000011"), "جلسات أعمال منظمة ومجدولة مسبقاً لضمان الفعالية", "ar", new Guid("cccc0050-0000-0000-0000-000000000002"), "لقاءات مجدولة" },
                    { new Guid("cccc0051-0000-0000-0000-000000000012"), "[TODO: Benefit description]", "en", new Guid("cccc0050-0000-0000-0000-000000000002"), "[TODO: Scheduled Meetings]" },
                    { new Guid("cccc0051-0000-0000-0000-000000000013"), "[TODO: Fayda açıklaması]", "tr", new Guid("cccc0050-0000-0000-0000-000000000002"), "[TODO: Planlı Toplantılar]" },
                    { new Guid("cccc0051-0000-0000-0000-000000000021"), "في أهم المراكز التجارية والاقتصادية بالمنطقة", "ar", new Guid("cccc0050-0000-0000-0000-000000000003"), "مواقع مميزة" },
                    { new Guid("cccc0051-0000-0000-0000-000000000022"), "[TODO: Benefit description]", "en", new Guid("cccc0050-0000-0000-0000-000000000003"), "[TODO: Prime Locations]" },
                    { new Guid("cccc0051-0000-0000-0000-000000000023"), "[TODO: Fayda açıklaması]", "tr", new Guid("cccc0050-0000-0000-0000-000000000003"), "[TODO: Seçkin Konumlar]" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_ServicePageBenefits_ServicePageId_SortOrder",
                table: "ServicePageBenefits",
                columns: new[] { "ServicePageId", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_ServicePageBenefitTranslations_ServicePageBenefitId_Locale",
                table: "ServicePageBenefitTranslations",
                columns: new[] { "ServicePageBenefitId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ServicePageExhibitions_ExhibitionId",
                table: "ServicePageExhibitions",
                column: "ExhibitionId");

            migrationBuilder.CreateIndex(
                name: "IX_ServicePageExhibitions_ServicePageId_ExhibitionId",
                table: "ServicePageExhibitions",
                columns: new[] { "ServicePageId", "ExhibitionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ServicePageExhibitions_ServicePageId_SortOrder",
                table: "ServicePageExhibitions",
                columns: new[] { "ServicePageId", "SortOrder" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ServicePageBenefitTranslations");

            migrationBuilder.DropTable(
                name: "ServicePageExhibitions");

            migrationBuilder.DropTable(
                name: "ServicePageBenefits");

            migrationBuilder.DropColumn(
                name: "CoverImageAlt",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "CtaButtonLabel",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "CtaText",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "CtaTitle",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "EmptyText",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "EmptyTitle",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "ExhibitionsSectionTitle",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "Intro",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "SeoDescription",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "SeoTitle",
                table: "ServicePageTranslations");

            migrationBuilder.DropColumn(
                name: "CoverImageHeight",
                table: "ServicePages");

            migrationBuilder.DropColumn(
                name: "CoverImageThumbUrl",
                table: "ServicePages");

            migrationBuilder.DropColumn(
                name: "CoverImageUrl",
                table: "ServicePages");

            migrationBuilder.DropColumn(
                name: "CoverImageWidth",
                table: "ServicePages");

            migrationBuilder.DropColumn(
                name: "CtaCustomUrl",
                table: "ServicePages");

            migrationBuilder.DropColumn(
                name: "CtaMode",
                table: "ServicePages");

            migrationBuilder.DropColumn(
                name: "SortOrder",
                table: "ServicePages");

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000001"),
                columns: new[] { "IsPublished", "RowVersion" },
                values: new object[] { true, "sp-1-v1" });
        }
    }
}
