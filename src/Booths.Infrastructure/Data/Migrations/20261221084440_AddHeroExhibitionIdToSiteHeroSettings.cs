using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddHeroExhibitionIdToSiteHeroSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "HeroExhibitionId",
                table: "SiteHeroSettings",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_SiteHeroSettings_HeroExhibitionId",
                table: "SiteHeroSettings",
                column: "HeroExhibitionId");

            migrationBuilder.AddForeignKey(
                name: "FK_SiteHeroSettings_Exhibitions_HeroExhibitionId",
                table: "SiteHeroSettings",
                column: "HeroExhibitionId",
                principalTable: "Exhibitions",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SiteHeroSettings_Exhibitions_HeroExhibitionId",
                table: "SiteHeroSettings");

            migrationBuilder.DropIndex(
                name: "IX_SiteHeroSettings_HeroExhibitionId",
                table: "SiteHeroSettings");

            migrationBuilder.DropColumn(
                name: "HeroExhibitionId",
                table: "SiteHeroSettings");
        }
    }
}
