using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddVisitorServices : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "VisitorServices",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    IconUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VisitorServices", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ExhibitionVisitorServices",
                columns: table => new
                {
                    ExhibitionId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VisitorServiceId = table.Column<Guid>(type: "uniqueidentifier", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExhibitionVisitorServices", x => new { x.ExhibitionId, x.VisitorServiceId });
                    table.ForeignKey(
                        name: "FK_ExhibitionVisitorServices_Exhibitions_ExhibitionId",
                        column: x => x.ExhibitionId,
                        principalTable: "Exhibitions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ExhibitionVisitorServices_VisitorServices_VisitorServiceId",
                        column: x => x.VisitorServiceId,
                        principalTable: "VisitorServices",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "VisitorServiceTranslations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VisitorServiceId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Locale = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VisitorServiceTranslations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_VisitorServiceTranslations_VisitorServices_VisitorServiceId",
                        column: x => x.VisitorServiceId,
                        principalTable: "VisitorServices",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ExhibitionVisitorServices_VisitorServiceId",
                table: "ExhibitionVisitorServices",
                column: "VisitorServiceId");

            migrationBuilder.CreateIndex(
                name: "IX_VisitorServices_IsActive_DisplayOrder",
                table: "VisitorServices",
                columns: new[] { "IsActive", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_VisitorServices_Slug",
                table: "VisitorServices",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_VisitorServiceTranslations_VisitorServiceId_Locale",
                table: "VisitorServiceTranslations",
                columns: new[] { "VisitorServiceId", "Locale" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ExhibitionVisitorServices");

            migrationBuilder.DropTable(
                name: "VisitorServiceTranslations");

            migrationBuilder.DropTable(
                name: "VisitorServices");
        }
    }
}
