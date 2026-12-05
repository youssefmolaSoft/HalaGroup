using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteSettingsSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SiteSettings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(254)", maxLength: 254, nullable: true),
                    WhatsAppNumber = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteSettings", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SiteSettingsTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SiteSettingsId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Address = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteSettingsTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SiteSettingsTranslations_SiteSettings_SiteSettingsId",
                        column: x => x.SiteSettingsId,
                        principalTable: "SiteSettings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SocialLinks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SiteSettingsId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Platform = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    Url = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SocialLinks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SocialLinks_SiteSettings_SiteSettingsId",
                        column: x => x.SiteSettingsId,
                        principalTable: "SiteSettings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "SiteSettings",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "Email", "LastModifiedAtUtc", "LastModifiedBy", "Phone", "RowVersion", "WhatsAppNumber" },
                values: new object[] { new Guid("bbbb0001-0000-0000-0000-000000000001"), new DateTime(2026, 12, 3, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", null, null, null, null, "settings-v1", null });

            migrationBuilder.InsertData(
                table: "SiteSettingsTranslations",
                columns: new[] { "Id", "Address", "Locale", "SiteSettingsId" },
                values: new object[,]
                {
                    { new Guid("bbbb0001-0000-0000-0000-000000000011"), null, "ar", new Guid("bbbb0001-0000-0000-0000-000000000001") },
                    { new Guid("bbbb0001-0000-0000-0000-000000000012"), null, "en", new Guid("bbbb0001-0000-0000-0000-000000000001") },
                    { new Guid("bbbb0001-0000-0000-0000-000000000013"), null, "tr", new Guid("bbbb0001-0000-0000-0000-000000000001") }
                });

            migrationBuilder.CreateIndex(
                name: "IX_SiteSettingsTranslations_SiteSettingsId_Locale",
                table: "SiteSettingsTranslations",
                columns: new[] { "SiteSettingsId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SocialLinks_SiteSettingsId_DisplayOrder",
                table: "SocialLinks",
                columns: new[] { "SiteSettingsId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_SocialLinks_SiteSettingsId_Platform",
                table: "SocialLinks",
                columns: new[] { "SiteSettingsId", "Platform" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SiteSettingsTranslations");

            migrationBuilder.DropTable(
                name: "SocialLinks");

            migrationBuilder.DropTable(
                name: "SiteSettings");
        }
    }
}
