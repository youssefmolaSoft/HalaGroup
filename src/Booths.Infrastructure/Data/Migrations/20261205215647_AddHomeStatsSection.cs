using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddHomeStatsSection : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "HomeStatItems",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Value = table.Column<int>(type: "int", nullable: false),
                    Suffix = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    IsVisible = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeStatItems", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "HomeStatItemTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HomeStatItemId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Label = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeStatItemTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HomeStatItemTranslations_HomeStatItems_HomeStatItemId",
                        column: x => x.HomeStatItemId,
                        principalTable: "HomeStatItems",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "HomeSectionSettings",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "IsVisible", "LastModifiedAtUtc", "LastModifiedBy", "RowVersion", "SectionKey" },
                values: new object[] { new Guid("dddd0001-0000-0000-0000-000000000004"), new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, null, null, "seedstatssection0000000000000001", 4 });

            migrationBuilder.InsertData(
                table: "HomeStatItems",
                columns: new[] { "Id", "CreatedAtUtc", "CreatedBy", "IsVisible", "LastModifiedAtUtc", "LastModifiedBy", "SortOrder", "Suffix", "Value" },
                values: new object[,]
                {
                    { new Guid("dddd0010-0000-0000-0000-000000000001"), new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, null, null, 1, "+", 45 },
                    { new Guid("dddd0010-0000-0000-0000-000000000002"), new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, null, null, 2, "+", 2500 },
                    { new Guid("dddd0010-0000-0000-0000-000000000003"), new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, null, null, 3, "+", 150000 },
                    { new Guid("dddd0010-0000-0000-0000-000000000004"), new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, true, null, null, 4, "+", 60 }
                });

            migrationBuilder.InsertData(
                table: "HomeStatItemTranslations",
                columns: new[] { "Id", "HomeStatItemId", "Label", "Locale" },
                values: new object[,]
                {
                    { new Guid("dddd0020-0000-0000-0000-000000000001"), new Guid("dddd0010-0000-0000-0000-000000000001"), "معرض دولي سنوياً", "ar" },
                    { new Guid("dddd0020-0000-0000-0000-000000000002"), new Guid("dddd0010-0000-0000-0000-000000000001"), "International Exhibitions", "en" },
                    { new Guid("dddd0020-0000-0000-0000-000000000003"), new Guid("dddd0010-0000-0000-0000-000000000001"), "Yıllık Uluslararası Fuar", "tr" },
                    { new Guid("dddd0020-0000-0000-0000-000000000011"), new Guid("dddd0010-0000-0000-0000-000000000002"), "شركة عارضة ومشاركة", "ar" },
                    { new Guid("dddd0020-0000-0000-0000-000000000012"), new Guid("dddd0010-0000-0000-0000-000000000002"), "Exhibiting Companies", "en" },
                    { new Guid("dddd0020-0000-0000-0000-000000000013"), new Guid("dddd0010-0000-0000-0000-000000000002"), "Katılımcı ve Ortak Şirket", "tr" },
                    { new Guid("dddd0020-0000-0000-0000-000000000021"), new Guid("dddd0010-0000-0000-0000-000000000003"), "زائر ومشتري تجاري", "ar" },
                    { new Guid("dddd0020-0000-0000-0000-000000000022"), new Guid("dddd0010-0000-0000-0000-000000000003"), "Trade Visitors", "en" },
                    { new Guid("dddd0020-0000-0000-0000-000000000023"), new Guid("dddd0010-0000-0000-0000-000000000003"), "Ticari Ziyaretçi ve Alıcı", "tr" },
                    { new Guid("dddd0020-0000-0000-0000-000000000031"), new Guid("dddd0010-0000-0000-0000-000000000004"), "دولة ممثلة بالوفود", "ar" },
                    { new Guid("dddd0020-0000-0000-0000-000000000032"), new Guid("dddd0010-0000-0000-0000-000000000004"), "Participating Countries", "en" },
                    { new Guid("dddd0020-0000-0000-0000-000000000033"), new Guid("dddd0010-0000-0000-0000-000000000004"), "Heyetlerle Temsil Edilen Ülke", "tr" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_HomeStatItems_SortOrder",
                table: "HomeStatItems",
                column: "SortOrder");

            migrationBuilder.CreateIndex(
                name: "IX_HomeStatItemTranslations_HomeStatItemId_Locale",
                table: "HomeStatItemTranslations",
                columns: new[] { "HomeStatItemId", "Locale" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "HomeStatItemTranslations");

            migrationBuilder.DropTable(
                name: "HomeStatItems");

            migrationBuilder.DeleteData(
                table: "HomeSectionSettings",
                keyColumn: "Id",
                keyValue: new Guid("dddd0001-0000-0000-0000-000000000004"));
        }
    }
}
