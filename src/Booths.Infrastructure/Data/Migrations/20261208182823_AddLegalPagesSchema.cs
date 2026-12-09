using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddLegalPagesSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "LegalPages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Kind = table.Column<int>(type: "int", nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    HasBeenPublished = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    PublishedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    EffectiveDate = table.Column<DateOnly>(type: "date", nullable: true),
                    ShowInFooter = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    FooterOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LegalPages", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "LegalPageRevisions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    LegalPageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    ContentHtml = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    TitleSnapshot = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    ChangedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ChangedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ContentHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Reason = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LegalPageRevisions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LegalPageRevisions_LegalPages_LegalPageId",
                        column: x => x.LegalPageId,
                        principalTable: "LegalPages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "LegalPageTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    LegalPageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    ContentHtml = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    SeoTitle = table.Column<string>(type: "nvarchar(70)", maxLength: 70, nullable: true),
                    SeoDescription = table.Column<string>(type: "nvarchar(170)", maxLength: 170, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LegalPageTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LegalPageTranslations_LegalPages_LegalPageId",
                        column: x => x.LegalPageId,
                        principalTable: "LegalPages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "LegalPages",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "EffectiveDate", "FooterOrder", "Kind", "LastModifiedAtUtc", "LastModifiedBy", "PublishedAtUtc", "RowVersion", "ShowInFooter", "Slug" },
                values: new object[,]
                {
                    { new Guid("eeee0001-0000-0000-0000-000000000001"), new DateTime(2026, 12, 8, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", null, 1, 1, null, null, null, "legal-privacy-v1", true, "privacy-policy" },
                    { new Guid("eeee0001-0000-0000-0000-000000000002"), new DateTime(2026, 12, 8, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", null, 2, 2, null, null, null, "legal-kvkk-v1", true, "kvkk" },
                    { new Guid("eeee0001-0000-0000-0000-000000000003"), new DateTime(2026, 12, 8, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", null, 3, 3, null, null, null, "legal-terms-v1", true, "terms" },
                    { new Guid("eeee0001-0000-0000-0000-000000000004"), new DateTime(2026, 12, 8, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", null, 4, 4, null, null, null, "legal-cookies-v1", true, "cookies" }
                });

            migrationBuilder.InsertData(
                table: "LegalPageTranslations",
                columns: new[] { "Id", "ContentHtml", "LegalPageId", "Locale", "SeoDescription", "SeoTitle", "Title" },
                values: new object[,]
                {
                    { new Guid("eeee0010-0000-0000-0000-000000000001"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000001"), "ar", null, null, "سياسة الخصوصية" },
                    { new Guid("eeee0010-0000-0000-0000-000000000002"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000001"), "en", null, null, "[TODO]" },
                    { new Guid("eeee0010-0000-0000-0000-000000000003"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000001"), "tr", null, null, "[TODO]" },
                    { new Guid("eeee0020-0000-0000-0000-000000000001"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000002"), "ar", null, null, "إشعار KVKK" },
                    { new Guid("eeee0020-0000-0000-0000-000000000002"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000002"), "en", null, null, "[TODO]" },
                    { new Guid("eeee0020-0000-0000-0000-000000000003"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000002"), "tr", null, null, "[TODO]" },
                    { new Guid("eeee0030-0000-0000-0000-000000000001"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000003"), "ar", null, null, "الشروط والأحكام" },
                    { new Guid("eeee0030-0000-0000-0000-000000000002"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000003"), "en", null, null, "[TODO]" },
                    { new Guid("eeee0030-0000-0000-0000-000000000003"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000003"), "tr", null, null, "[TODO]" },
                    { new Guid("eeee0040-0000-0000-0000-000000000001"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000004"), "ar", null, null, "سياسة ملفات تعريف الارتباط" },
                    { new Guid("eeee0040-0000-0000-0000-000000000002"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000004"), "en", null, null, "[TODO]" },
                    { new Guid("eeee0040-0000-0000-0000-000000000003"), "<p>[TODO: legal text to be provided by the client / their lawyer]</p>", new Guid("eeee0001-0000-0000-0000-000000000004"), "tr", null, null, "[TODO]" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_LegalPageRevisions_LegalPageId_Locale_ChangedAtUtc",
                table: "LegalPageRevisions",
                columns: new[] { "LegalPageId", "Locale", "ChangedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_LegalPages_IsPublished_ShowInFooter_FooterOrder",
                table: "LegalPages",
                columns: new[] { "IsPublished", "ShowInFooter", "FooterOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_LegalPages_Kind",
                table: "LegalPages",
                column: "Kind",
                unique: true,
                filter: "Kind <> 5");

            migrationBuilder.CreateIndex(
                name: "IX_LegalPages_Slug",
                table: "LegalPages",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_LegalPageTranslations_LegalPageId_Locale",
                table: "LegalPageTranslations",
                columns: new[] { "LegalPageId", "Locale" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "LegalPageRevisions");

            migrationBuilder.DropTable(
                name: "LegalPageTranslations");

            migrationBuilder.DropTable(
                name: "LegalPages");
        }
    }
}
