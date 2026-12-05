using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Booths.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class SimplifyExhibitionEntity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Migrate existing Highlights JSON arrays into bullet lists inside Description before dropping Highlights
            migrationBuilder.Sql(@"
UPDATE et
SET [Description] =
    CASE
        WHEN NULLIF(LTRIM(RTRIM(ISNULL(et.[Description], N''))), N'') IS NULL
            THEN N'<ul>' + items.ListHtml + N'</ul>'
        ELSE et.[Description] + N'<ul>' + items.ListHtml + N'</ul>'
    END
FROM [ExhibitionTranslations] AS et
CROSS APPLY (
    SELECT STRING_AGG(
        N'<li>' + REPLACE(REPLACE(REPLACE(LTRIM(RTRIM(j.[value])), N'&', N'&amp;'), N'<', N'&lt;'), N'>', N'&gt;') + N'</li>',
        N''
    ) AS ListHtml
    FROM OPENJSON(et.[Highlights]) AS j
    WHERE NULLIF(LTRIM(RTRIM(j.[value])), N'') IS NOT NULL
) AS items
WHERE et.[Highlights] IS NOT NULL
  AND ISJSON(et.[Highlights]) = 1
  AND items.ListHtml IS NOT NULL;
");

            migrationBuilder.DropColumn(
                name: "ExhibitorProfile",
                table: "ExhibitionTranslations");

            migrationBuilder.DropColumn(
                name: "Highlights",
                table: "ExhibitionTranslations");

            migrationBuilder.DropColumn(
                name: "VisitorProfile",
                table: "ExhibitionTranslations");

            migrationBuilder.DropColumn(
                name: "BoothBookingOpen",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "BoothPriceFrom",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "CountriesCount",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "Currency",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "EditionYear",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "ExhibitorsCount",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "ExpectedVisitors",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "LogoUrl",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "VisitorRegistrationOpen",
                table: "Exhibitions");

            migrationBuilder.RenameColumn(
                name: "FloorPlanUrl",
                table: "Exhibitions",
                newName: "BrochureUrl");

            migrationBuilder.AddColumn<string>(
                name: "ContactPersonName",
                table: "Exhibitions",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContactPhone",
                table: "Exhibitions",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ContactPersonName",
                table: "Exhibitions");

            migrationBuilder.DropColumn(
                name: "ContactPhone",
                table: "Exhibitions");

            migrationBuilder.RenameColumn(
                name: "BrochureUrl",
                table: "Exhibitions",
                newName: "FloorPlanUrl");

            migrationBuilder.AddColumn<string>(
                name: "ExhibitorProfile",
                table: "ExhibitionTranslations",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Highlights",
                table: "ExhibitionTranslations",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "VisitorProfile",
                table: "ExhibitionTranslations",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "BoothBookingOpen",
                table: "Exhibitions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<decimal>(
                name: "BoothPriceFrom",
                table: "Exhibitions",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CountriesCount",
                table: "Exhibitions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Currency",
                table: "Exhibitions",
                type: "nvarchar(3)",
                maxLength: 3,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "EditionYear",
                table: "Exhibitions",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "ExhibitorsCount",
                table: "Exhibitions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ExpectedVisitors",
                table: "Exhibitions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LogoUrl",
                table: "Exhibitions",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "VisitorRegistrationOpen",
                table: "Exhibitions",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }
    }
}
