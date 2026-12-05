using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddServicePageShowInNavigation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "ShowInNavigation",
                table: "ServicePages",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000001"),
                columns: new[] { "ShowInNavigation", "ShowOnHome" },
                values: new object[] { true, false });

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000002"),
                column: "ShowInNavigation",
                value: true);

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000003"),
                column: "ShowInNavigation",
                value: true);

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000004"),
                column: "ShowInNavigation",
                value: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ShowInNavigation",
                table: "ServicePages");

            migrationBuilder.UpdateData(
                table: "ServicePages",
                keyColumn: "Id",
                keyValue: new Guid("cccc0002-0000-0000-0000-000000000001"),
                column: "ShowOnHome",
                value: true);
        }
    }
}
