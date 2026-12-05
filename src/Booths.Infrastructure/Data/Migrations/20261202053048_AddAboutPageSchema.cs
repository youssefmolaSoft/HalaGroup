using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddAboutPageSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AboutPages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HeroImageUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    HeroThumbUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    StoryImageUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    StoryThumbUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    RowVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AboutPages", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "AboutPageImages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    AboutPageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ImageUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    ThumbUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Width = table.Column<int>(type: "int", nullable: false),
                    Height = table.Column<int>(type: "int", nullable: false),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AboutPageImages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AboutPageImages_AboutPages_AboutPageId",
                        column: x => x.AboutPageId,
                        principalTable: "AboutPages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AboutPageTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    AboutPageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Subtitle = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Story = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Vision = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Mission = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    SeoTitle = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    SeoDescription = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AboutPageTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AboutPageTranslations_AboutPages_AboutPageId",
                        column: x => x.AboutPageId,
                        principalTable: "AboutPages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AboutValues",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    AboutPageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    IconKey = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AboutValues", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AboutValues_AboutPages_AboutPageId",
                        column: x => x.AboutPageId,
                        principalTable: "AboutPages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AboutPageImageTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    AboutPageImageId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Caption = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    AltText = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AboutPageImageTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AboutPageImageTranslations_AboutPageImages_AboutPageImageId",
                        column: x => x.AboutPageImageId,
                        principalTable: "AboutPageImages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AboutValueTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    AboutValueId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AboutValueTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AboutValueTranslations_AboutValues_AboutValueId",
                        column: x => x.AboutValueId,
                        principalTable: "AboutValues",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "AboutPages",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "HeroImageUrl", "HeroThumbUrl", "LastModifiedAtUtc", "LastModifiedBy", "RowVersion", "StoryImageUrl", "StoryThumbUrl" },
                values: new object[] { new Guid("aaaa0001-0000-0000-0000-000000000001"), new DateTime(2026, 12, 1, 0, 0, 0, 0, DateTimeKind.Utc), "system-migration", null, null, null, null, "about-v1", null, null });

            migrationBuilder.InsertData(
                table: "AboutPageTranslations",
                columns: new[] { "Id", "AboutPageId", "Locale", "Mission", "SeoDescription", "SeoTitle", "Story", "Subtitle", "Title", "Vision" },
                values: new object[,]
                {
                    { new Guid("aaaa0001-0000-0000-0000-000000000011"), new Guid("aaaa0001-0000-0000-0000-000000000001"), "ar", null, null, null, null, null, "", null },
                    { new Guid("aaaa0001-0000-0000-0000-000000000012"), new Guid("aaaa0001-0000-0000-0000-000000000001"), "en", null, null, null, null, null, "", null },
                    { new Guid("aaaa0001-0000-0000-0000-000000000013"), new Guid("aaaa0001-0000-0000-0000-000000000001"), "tr", null, null, null, null, null, "", null }
                });

            migrationBuilder.CreateIndex(
                name: "IX_AboutPageImages_AboutPageId_DisplayOrder",
                table: "AboutPageImages",
                columns: new[] { "AboutPageId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_AboutPageImageTranslations_AboutPageImageId_Locale",
                table: "AboutPageImageTranslations",
                columns: new[] { "AboutPageImageId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AboutPageTranslations_AboutPageId_Locale",
                table: "AboutPageTranslations",
                columns: new[] { "AboutPageId", "Locale" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AboutValues_AboutPageId_DisplayOrder",
                table: "AboutValues",
                columns: new[] { "AboutPageId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_AboutValueTranslations_AboutValueId_Locale",
                table: "AboutValueTranslations",
                columns: new[] { "AboutValueId", "Locale" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AboutPageImageTranslations");

            migrationBuilder.DropTable(
                name: "AboutPageTranslations");

            migrationBuilder.DropTable(
                name: "AboutValueTranslations");

            migrationBuilder.DropTable(
                name: "AboutPageImages");

            migrationBuilder.DropTable(
                name: "AboutValues");

            migrationBuilder.DropTable(
                name: "AboutPages");
        }
    }
}
