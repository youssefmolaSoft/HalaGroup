using Booths.Infrastructure.Data;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Booths.IntegrationTests;

public class SiteSettingsMigrationSqliteTests
{
    [Fact]
    public async Task HomeSeo_EditedValue_IsPreserved_AndConditionalSeedingIsIdempotent()
    {
        await using var connection = new SqliteConnection("DataSource=:memory:");
        await connection.OpenAsync();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(connection)
            .Options;

        await using var db = new BoothsDbContext(options);
        await db.Database.EnsureCreatedAsync();

        // Simulate pre-migration legacy state: admin edited Arabic title, while English still has the previous default
        var arRow = await db.SiteSettingsTranslations.FirstAsync(t => t.Locale == "ar");
        var enRow = await db.SiteSettingsTranslations.FirstAsync(t => t.Locale == "en");
        arRow.HomeSeoTitle = "عنوان مخصص من الإدارة";
        enRow.HomeSeoTitle = "Hala Group | International Exhibitions & Conferences in Turkey";
        await db.SaveChangesAsync();

        // Execute the exact conditional SQL from UpdateHomeSeoDefaults.Up twice to prove idempotency
        for (int pass = 0; pass < 2; pass++)
        {
            await db.Database.ExecuteSqlRawAsync(@"
                UPDATE SiteSettingsTranslations
                SET HomeSeoTitle = 'هلا جروب | تنظيم المعارض والمؤتمرات الدولية في تركيا'
                WHERE Locale = 'ar'
                  AND (HomeSeoTitle IS NULL OR HomeSeoTitle = 'هلا جروب | بوابتك إلى أهم المعارض والمؤتمرات الدولية في تركيا');

                UPDATE SiteSettingsTranslations
                SET HomeSeoTitle = 'Hala Group | International Exhibitions in Turkey'
                WHERE Locale = 'en'
                  AND (HomeSeoTitle IS NULL OR HomeSeoTitle = 'Hala Group | International Exhibitions & Conferences in Turkey');
            ");
        }

        db.ChangeTracker.Clear();
        var afterAr = await db.SiteSettingsTranslations.AsNoTracking().FirstAsync(t => t.Locale == "ar");
        var afterEn = await db.SiteSettingsTranslations.AsNoTracking().FirstAsync(t => t.Locale == "en");

        afterAr.HomeSeoTitle.Should().Be("عنوان مخصص من الإدارة");
        afterEn.HomeSeoTitle.Should().Be("Hala Group | International Exhibitions in Turkey");
    }
}
