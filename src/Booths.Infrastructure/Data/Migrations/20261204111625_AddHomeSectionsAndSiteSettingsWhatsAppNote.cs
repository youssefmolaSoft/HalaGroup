using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddHomeSectionsAndSiteSettingsWhatsAppNote : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "WhatsAppNote",
                table: "SiteSettingsTranslations",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "GalleryImages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ImageUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    ThumbUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Width = table.Column<int>(type: "int", nullable: false),
                    Height = table.Column<int>(type: "int", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GalleryImages", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "HomeContactCtas",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    IsVisible = table.Column<bool>(type: "bit", nullable: false),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeContactCtas", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "HomeSectionSettings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SectionKey = table.Column<int>(type: "int", nullable: false),
                    IsVisible = table.Column<bool>(type: "bit", nullable: false),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeSectionSettings", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ServicePages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    IconKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ShowOnHome = table.Column<bool>(type: "bit", nullable: false),
                    HomeSortOrder = table.Column<int>(type: "int", nullable: false),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServicePages", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Testimonials",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    AuthorName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Rating = table.Column<int>(type: "int", nullable: true),
                    AvatarUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    IsFeatured = table.Column<bool>(type: "bit", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Testimonials", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "GalleryImageTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    GalleryImageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    AltText = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Caption = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GalleryImageTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GalleryImageTranslations_GalleryImages_GalleryImageId",
                        column: x => x.GalleryImageId,
                        principalTable: "GalleryImages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HomeContactCtaBenefits",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HomeContactCtaId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    IconKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeContactCtaBenefits", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HomeContactCtaBenefits_HomeContactCtas_HomeContactCtaId",
                        column: x => x.HomeContactCtaId,
                        principalTable: "HomeContactCtas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HomeContactCtaTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HomeContactCtaId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Intro = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeContactCtaTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HomeContactCtaTranslations_HomeContactCtas_HomeContactCtaId",
                        column: x => x.HomeContactCtaId,
                        principalTable: "HomeContactCtas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HomeSectionTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HomeSectionSettingId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Subtitle = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeSectionTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HomeSectionTranslations_HomeSectionSettings_HomeSectionSettingId",
                        column: x => x.HomeSectionSettingId,
                        principalTable: "HomeSectionSettings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ServicePageTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ServicePageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    ShortDescription = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    Description = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServicePageTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ServicePageTranslations_ServicePages_ServicePageId",
                        column: x => x.ServicePageId,
                        principalTable: "ServicePages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "TestimonialTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TestimonialId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    AuthorRole = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    Quote = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TestimonialTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TestimonialTranslations_Testimonials_TestimonialId",
                        column: x => x.TestimonialId,
                        principalTable: "Testimonials",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HomeContactCtaBenefitTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HomeContactCtaBenefitId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeContactCtaBenefitTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HomeContactCtaBenefitTranslations_HomeContactCtaBenefits_HomeContactCtaBenefitId",
                        column: x => x.HomeContactCtaBenefitId,
                        principalTable: "HomeContactCtaBenefits",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "HomeContactCtas",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "IsVisible", "LastModifiedAtUtc", "LastModifiedBy", "RowVersion" },
                values: new object[] { new Guid("cccc0003-0000-0000-0000-000000000001"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", true, null, null, "cta-v1" });

            migrationBuilder.InsertData(
                table: "HomeSectionSettings",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "IsVisible", "LastModifiedAtUtc", "LastModifiedBy", "RowVersion", "SectionKey" },
                values: new object[,]
                {
                    { new Guid("cccc0001-0000-0000-0000-000000000001"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", true, null, null, "sec-services-v1", 1 },
                    { new Guid("cccc0001-0000-0000-0000-000000000002"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", true, null, null, "sec-testimonials-v1", 2 },
                    { new Guid("cccc0001-0000-0000-0000-000000000003"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", true, null, null, "sec-gallery-v1", 3 }
                });

            migrationBuilder.InsertData(
                table: "ServicePages",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "HomeSortOrder", "IconKey", "IsPublished", "LastModifiedAtUtc", "LastModifiedBy", "RowVersion", "ShowOnHome", "Slug" },
                values: new object[,]
                {
                    { new Guid("cccc0002-0000-0000-0000-000000000001"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", 0, "briefcase", true, null, null, "sp-1-v1", true, "b2b-exhibitions" },
                    { new Guid("cccc0002-0000-0000-0000-000000000002"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", 1, "calendar", true, null, null, "sp-2-v1", true, "booth-design" },
                    { new Guid("cccc0002-0000-0000-0000-000000000003"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", 2, "globe", true, null, null, "sp-3-v1", true, "trade-delegations" },
                    { new Guid("cccc0002-0000-0000-0000-000000000004"), new DateTime(2026, 12, 4, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", 3, "users", true, null, null, "sp-4-v1", true, "travel-hospitality" }
                });

            migrationBuilder.UpdateData(
                table: "SiteSettingsTranslations",
                keyColumn: "Id",
                keyValue: new Guid("bbbb0001-0000-0000-0000-000000000011"),
                column: "WhatsAppNote",
                value: null);

            migrationBuilder.UpdateData(
                table: "SiteSettingsTranslations",
                keyColumn: "Id",
                keyValue: new Guid("bbbb0001-0000-0000-0000-000000000012"),
                column: "WhatsAppNote",
                value: null);

            migrationBuilder.UpdateData(
                table: "SiteSettingsTranslations",
                keyColumn: "Id",
                keyValue: new Guid("bbbb0001-0000-0000-0000-000000000013"),
                column: "WhatsAppNote",
                value: null);

            migrationBuilder.InsertData(
                table: "HomeContactCtaBenefits",
                columns: new[] { "Id", "HomeContactCtaId", "IconKey", "SortOrder" },
                values: new object[,]
                {
                    { new Guid("cccc0003-0000-0000-0000-000000000011"), new Guid("cccc0003-0000-0000-0000-000000000001"), "trending-up", 0 },
                    { new Guid("cccc0003-0000-0000-0000-000000000012"), new Guid("cccc0003-0000-0000-0000-000000000001"), "share", 1 },
                    { new Guid("cccc0003-0000-0000-0000-000000000013"), new Guid("cccc0003-0000-0000-0000-000000000001"), "shield-check", 2 }
                });

            migrationBuilder.InsertData(
                table: "HomeContactCtaTranslations",
                columns: new[] { "Id", "HomeContactCtaId", "Intro", "Locale", "Title" },
                values: new object[,]
                {
                    { new Guid("cccc0030-0000-0000-0000-000000000001"), new Guid("cccc0003-0000-0000-0000-000000000001"), "[TODO: figure to be confirmed by the client]", "ar", "هل ترغب بتنظيم معرضك القادم معنا؟" },
                    { new Guid("cccc0030-0000-0000-0000-000000000002"), new Guid("cccc0003-0000-0000-0000-000000000001"), "[TODO: figure to be confirmed by the client]", "en", "[TODO: Ready to organize your next exhibition with us?]" },
                    { new Guid("cccc0030-0000-0000-0000-000000000003"), new Guid("cccc0003-0000-0000-0000-000000000001"), "[TODO: figure to be confirmed by the client]", "tr", "[TODO: Bir sonraki fuarınızı bizimle düzenlemek ister misiniz?]" }
                });

            migrationBuilder.InsertData(
                table: "HomeSectionTranslations",
                columns: new[] { "Id", "HomeSectionSettingId", "Locale", "Subtitle", "Title" },
                values: new object[,]
                {
                    { new Guid("cccc0010-0000-0000-0000-000000000001"), new Guid("cccc0001-0000-0000-0000-000000000001"), "ar", "حلول متكاملة لتنظيم المعارض والفعاليات", "خدماتنا" },
                    { new Guid("cccc0010-0000-0000-0000-000000000002"), new Guid("cccc0001-0000-0000-0000-000000000001"), "en", "[TODO: Services Subtitle]", "[TODO: Services Title]" },
                    { new Guid("cccc0010-0000-0000-0000-000000000003"), new Guid("cccc0001-0000-0000-0000-000000000001"), "tr", "[TODO: Alt Başlık]", "[TODO: Hizmetler Başlığı]" },
                    { new Guid("cccc0010-0000-0000-0000-000000000011"), new Guid("cccc0001-0000-0000-0000-000000000002"), "ar", "ماذا يقول شركاؤنا عن تجربتهم معنا", "آراء عملائنا" },
                    { new Guid("cccc0010-0000-0000-0000-000000000012"), new Guid("cccc0001-0000-0000-0000-000000000002"), "en", "[TODO: Testimonials Subtitle]", "[TODO: Client Testimonials]" },
                    { new Guid("cccc0010-0000-0000-0000-000000000013"), new Guid("cccc0001-0000-0000-0000-000000000002"), "tr", "[TODO: Alt Başlık]", "[TODO: Müşteri Yorumları]" },
                    { new Guid("cccc0010-0000-0000-0000-000000000021"), new Guid("cccc0001-0000-0000-0000-000000000003"), "ar", "لقطات من فعاليات سابقة", "من معارضنا" },
                    { new Guid("cccc0010-0000-0000-0000-000000000022"), new Guid("cccc0001-0000-0000-0000-000000000003"), "en", "[TODO: Gallery Subtitle]", "[TODO: From Our Exhibitions]" },
                    { new Guid("cccc0010-0000-0000-0000-000000000023"), new Guid("cccc0001-0000-0000-0000-000000000003"), "tr", "[TODO: Galeri Alt Başlığı]", "[TODO: Fuarlarımızdan]" }
                });

            migrationBuilder.InsertData(
                table: "ServicePageTranslations",
                columns: new[] { "Id", "Description", "Locale", "ServicePageId", "ShortDescription", "Title" },
                values: new object[,]
                {
                    { new Guid("cccc0020-0000-0000-0000-000000000001"), null, "ar", new Guid("cccc0002-0000-0000-0000-000000000001"), "معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية", "معارض الـ B2B" },
                    { new Guid("cccc0020-0000-0000-0000-000000000002"), null, "en", new Guid("cccc0002-0000-0000-0000-000000000001"), "[TODO: Short description]", "[TODO: B2B Exhibitions]" },
                    { new Guid("cccc0020-0000-0000-0000-000000000003"), null, "tr", new Guid("cccc0002-0000-0000-0000-000000000001"), "[TODO: Kısa açıklama]", "[TODO: B2B Fuarlar]" },
                    { new Guid("cccc0020-0000-0000-0000-000000000011"), null, "ar", new Guid("cccc0002-0000-0000-0000-000000000002"), "حجز المساحات وتصميم وتنفيذ أجنحة احترافية تعكس هوية علامتك", "حجز وتصميم الأجنحة" },
                    { new Guid("cccc0020-0000-0000-0000-000000000012"), null, "en", new Guid("cccc0002-0000-0000-0000-000000000002"), "[TODO: Short description]", "[TODO: Booth Design & Booking]" },
                    { new Guid("cccc0020-0000-0000-0000-000000000013"), null, "tr", new Guid("cccc0002-0000-0000-0000-000000000002"), "[TODO: Kısa açıklama]", "[TODO: Stand Tasarımı ve Kiralama]" },
                    { new Guid("cccc0020-0000-0000-0000-000000000021"), null, "ar", new Guid("cccc0002-0000-0000-0000-000000000003"), "استقطاب وتنظيم الوفود التجارية وربط المشترين بالمصنعين", "الوفود التجارية" },
                    { new Guid("cccc0020-0000-0000-0000-000000000022"), null, "en", new Guid("cccc0002-0000-0000-0000-000000000003"), "[TODO: Short description]", "[TODO: Trade Delegations]" },
                    { new Guid("cccc0020-0000-0000-0000-000000000023"), null, "tr", new Guid("cccc0002-0000-0000-0000-000000000003"), "[TODO: Kısa açıklama]", "[TODO: Ticari Heyetler]" },
                    { new Guid("cccc0020-0000-0000-0000-000000000031"), null, "ar", new Guid("cccc0002-0000-0000-0000-000000000004"), "حجوزات الفنادق والاستقبال من المطار والمرافقة اللوجستية الكاملة", "السفر والإقامة" },
                    { new Guid("cccc0020-0000-0000-0000-000000000032"), null, "en", new Guid("cccc0002-0000-0000-0000-000000000004"), "[TODO: Short description]", "[TODO: Travel & Hospitality]" },
                    { new Guid("cccc0020-0000-0000-0000-000000000033"), null, "tr", new Guid("cccc0002-0000-0000-0000-000000000004"), "[TODO: Kısa açıklama]", "[TODO: Seyahat ve Konaklama]" }
                });

            migrationBuilder.InsertData(
                table: "HomeContactCtaBenefitTranslations",
                columns: new[] { "Id", "Description", "HomeContactCtaBenefitId", "Locale", "Title" },
                values: new object[,]
                {
                    { new Guid("cccc0040-0000-0000-0000-000000000001"), "وصول مباشر لآلاف العملاء المحتملين", new Guid("cccc0003-0000-0000-0000-000000000011"), "ar", "زيادة مبيعاتك" },
                    { new Guid("cccc0040-0000-0000-0000-000000000002"), "[TODO: Benefit 1 Description]", new Guid("cccc0003-0000-0000-0000-000000000011"), "en", "[TODO: Benefit 1 Title]" },
                    { new Guid("cccc0040-0000-0000-0000-000000000003"), "[TODO: Avantaj 1 Açıklama]", new Guid("cccc0003-0000-0000-0000-000000000011"), "tr", "[TODO: Avantaj 1 Başlık]" },
                    { new Guid("cccc0040-0000-0000-0000-000000000011"), "التواصل مع شركاء أعمال جدد", new Guid("cccc0003-0000-0000-0000-000000000012"), "ar", "بناء شبكة علاقات" },
                    { new Guid("cccc0040-0000-0000-0000-000000000012"), "[TODO: Benefit 2 Description]", new Guid("cccc0003-0000-0000-0000-000000000012"), "en", "[TODO: Benefit 2 Title]" },
                    { new Guid("cccc0040-0000-0000-0000-000000000013"), "[TODO: Avantaj 2 Açıklama]", new Guid("cccc0003-0000-0000-0000-000000000012"), "tr", "[TODO: Avantaj 2 Başlık]" },
                    { new Guid("cccc0040-0000-0000-0000-000000000021"), "من التخطيط إلى التنفيذ والمتابعة", new Guid("cccc0003-0000-0000-0000-000000000013"), "ar", "خدمة شاملة" },
                    { new Guid("cccc0040-0000-0000-0000-000000000022"), "[TODO: Benefit 3 Description]", new Guid("cccc0003-0000-0000-0000-000000000013"), "en", "[TODO: Benefit 3 Title]" },
                    { new Guid("cccc0040-0000-0000-0000-000000000023"), "[TODO: Avantaj 3 Açıklama]", new Guid("cccc0003-0000-0000-0000-000000000013"), "tr", "[TODO: Avantaj 3 Başlık]" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_GalleryImages_IsActive_SortOrder",
                table: "GalleryImages",
                columns: new[] { "IsActive", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_GalleryImageTranslations_GalleryImageId_Locale",
                table: "GalleryImageTranslations",
                columns: new[] { "GalleryImageId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomeContactCtaBenefits_HomeContactCtaId",
                table: "HomeContactCtaBenefits",
                column: "HomeContactCtaId");

            migrationBuilder.CreateIndex(
                name: "IX_HomeContactCtaBenefitTranslations_HomeContactCtaBenefitId_Locale",
                table: "HomeContactCtaBenefitTranslations",
                columns: new[] { "HomeContactCtaBenefitId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomeContactCtaTranslations_HomeContactCtaId_Locale",
                table: "HomeContactCtaTranslations",
                columns: new[] { "HomeContactCtaId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomeSectionSettings_SectionKey",
                table: "HomeSectionSettings",
                column: "SectionKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomeSectionTranslations_HomeSectionSettingId_Locale",
                table: "HomeSectionTranslations",
                columns: new[] { "HomeSectionSettingId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ServicePages_Slug",
                table: "ServicePages",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ServicePageTranslations_ServicePageId_Locale",
                table: "ServicePageTranslations",
                columns: new[] { "ServicePageId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Testimonials_IsActive_SortOrder",
                table: "Testimonials",
                columns: new[] { "IsActive", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_TestimonialTranslations_TestimonialId_Locale",
                table: "TestimonialTranslations",
                columns: new[] { "TestimonialId", "Locale" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "GalleryImageTranslations");

            migrationBuilder.DropTable(
                name: "HomeContactCtaBenefitTranslations");

            migrationBuilder.DropTable(
                name: "HomeContactCtaTranslations");

            migrationBuilder.DropTable(
                name: "HomeSectionTranslations");

            migrationBuilder.DropTable(
                name: "ServicePageTranslations");

            migrationBuilder.DropTable(
                name: "TestimonialTranslations");

            migrationBuilder.DropTable(
                name: "GalleryImages");

            migrationBuilder.DropTable(
                name: "HomeContactCtaBenefits");

            migrationBuilder.DropTable(
                name: "HomeSectionSettings");

            migrationBuilder.DropTable(
                name: "ServicePages");

            migrationBuilder.DropTable(
                name: "Testimonials");

            migrationBuilder.DropTable(
                name: "HomeContactCtas");

            migrationBuilder.DropColumn(
                name: "WhatsAppNote",
                table: "SiteSettingsTranslations");
        }
    }
}
