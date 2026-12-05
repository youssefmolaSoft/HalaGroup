using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteHeroSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SiteHeroSettings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteHeroSettings", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SiteHeroTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SiteHeroSettingId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Badge = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    TitlePart1 = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    TitleHighlight = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    TitlePart2 = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteHeroTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SiteHeroTranslations_SiteHeroSettings_SiteHeroSettingId",
                        column: x => x.SiteHeroSettingId,
                        principalTable: "SiteHeroSettings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SiteHeroTranslations_SiteHeroSettingId_Locale",
                table: "SiteHeroTranslations",
                columns: new[] { "SiteHeroSettingId", "Locale" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SiteHeroTranslations");

            migrationBuilder.DropTable(
                name: "SiteHeroSettings");
        }
    }
}
