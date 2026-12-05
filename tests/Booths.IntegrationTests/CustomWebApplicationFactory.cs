using Booths.Application.Auth.Constants;
using Booths.Domain.Entities.Identity;
using Booths.Infrastructure.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.IntegrationTests;

public class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = "TestDb_" + Guid.NewGuid();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("UseInMemoryDatabase", "true");
        builder.UseSetting("InMemoryDatabaseName", _databaseName);

        builder.ConfigureAppConfiguration((context, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["UseInMemoryDatabase"] = "true",
                ["InMemoryDatabaseName"] = _databaseName,
                ["JwtSettings:Secret"] = "BoothsEnterpriseProductionGradeJwtSecretKey2026!@#$%^&*()_+",
                ["JwtSettings:Issuer"] = "BoothsApi",
                ["JwtSettings:Audience"] = "BoothsDashboard",
                ["JwtSettings:AccessTokenExpirationMinutes"] = "15",
                ["JwtSettings:RefreshTokenExpirationDays"] = "7",
                ["RateLimiting:LoginPermitLimit"] = "1000",
                ["RateLimiting:RefreshPermitLimit"] = "1000",
                ["RateLimiting:ForgotPermitLimit"] = "1000"
            });
        });

        builder.ConfigureServices(services =>
        {
            var sp = services.BuildServiceProvider();
            using var scope = sp.CreateScope();
            var scopedServices = scope.ServiceProvider;
            var db = scopedServices.GetRequiredService<BoothsDbContext>();
            var roleManager = scopedServices.GetRequiredService<RoleManager<ApplicationRole>>();
            var userManager = scopedServices.GetRequiredService<UserManager<ApplicationUser>>();

            db.Database.EnsureCreated();

            // 1. Roles
            foreach (var role in AppRoles.AllRoles)
            {
                if (!roleManager.RoleExistsAsync(role).GetAwaiter().GetResult())
                {
                    roleManager.CreateAsync(new ApplicationRole(role)).GetAwaiter().GetResult();
                }
            }

            // 2. SuperAdmin
            CreateTestUser(userManager, "superadmin@halagroup.com", "SuperAdmin@Hala2026!", "Super Admin", AppRoles.SuperAdmin, true);

            // 3. Editor
            CreateTestUser(userManager, "editor@halagroup.com", "Editor@Hala2026!", "Content Editor", AppRoles.Editor, true);

            // 4. Viewer
            CreateTestUser(userManager, "viewer@halagroup.com", "Viewer@Hala2026!", "System Viewer", AppRoles.Viewer, true);

            // 5. Inactive User
            CreateTestUser(userManager, "inactive@halagroup.com", "Inactive@Hala2026!", "Inactive Account", AppRoles.Viewer, false);
        });
    }

    private static void CreateTestUser(
        UserManager<ApplicationUser> userManager,
        string email,
        string password,
        string fullName,
        string role,
        bool isActive)
    {
        var existing = userManager.FindByEmailAsync(email).GetAwaiter().GetResult();
        if (existing == null)
        {
            var user = new ApplicationUser
            {
                FullName = fullName,
                Email = email,
                UserName = email,
                EmailConfirmed = true,
                IsActive = isActive,
                InviteAcceptedAtUtc = DateTime.UtcNow,
                CreatedAtUtc = DateTime.UtcNow
            };

            var res = userManager.CreateAsync(user, password).GetAwaiter().GetResult();
            if (res.Succeeded)
            {
                userManager.AddToRoleAsync(user, role).GetAwaiter().GetResult();
            }
        }
    }
}
