using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddExhibitionTypeForConferences : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Exhibitions_IsFeatured",
                table: "Exhibitions");

            migrationBuilder.DropIndex(
                name: "IX_Exhibitions_Status",
                table: "Exhibitions");

            migrationBuilder.AddColumn<int>(
                name: "Type",
                table: "Exhibitions",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.CreateIndex(
                name: "IX_Exhibitions_Type_IsFeatured_Status_EndDate",
                table: "Exhibitions",
                columns: new[] { "Type", "IsFeatured", "Status", "EndDate" });

            migrationBuilder.CreateIndex(
                name: "IX_Exhibitions_Type_Status_StartDate",
                table: "Exhibitions",
                columns: new[] { "Type", "Status", "StartDate" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Exhibitions_Type_IsFeatured_Status_EndDate",
                table: "Exhibitions");

            migrationBuilder.DropIndex(
                name: "IX_Exhibitions_Type_Status_StartDate",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "Type",
                table: "Exhibitions");

            migrationBuilder.CreateIndex(
                name: "IX_Exhibitions_IsFeatured",
                table: "Exhibitions",
                column: "IsFeatured");

            migrationBuilder.CreateIndex(
                name: "IX_Exhibitions_Status",
                table: "Exhibitions",
                column: "Status");
        }
    }
}
