using Booths.Application.AboutPage.Interfaces;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Interfaces;
using Booths.Application.Common.Models;
using Booths.Application.Exhibitions.Interfaces;
using Booths.Application.Sectors.Interfaces;
using Booths.Application.SiteContent.Interfaces;
using Booths.Application.HomeSections.Interfaces;
using Booths.Application.LegalPages.Interfaces;
using Booths.Application.ServicePages.Interfaces;
using Booths.Application.SiteSettings.Interfaces;
using Booths.Application.Statistics.Interfaces;
using Booths.Application.Venues.Interfaces;
using Booths.Application.VisitorServices.Interfaces;
using Booths.Domain.Entities.Identity;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Repositories;
using Booths.Infrastructure.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Booths.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        if (configuration.GetValue<bool>("UseInMemoryDatabase"))
        {
            var dbName = configuration["InMemoryDatabaseName"] ?? "BoothsTestDb";
            services.AddDbContext<BoothsDbContext>(options =>
            {
                options.UseInMemoryDatabase(dbName);
                options.ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning));
            });
        }
        else
        {
            var connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

            services.AddDbContext<BoothsDbContext>(options =>
            {
                options.UseSqlServer(connectionString, sqlOptions =>
                {
                    sqlOptions.MigrationsAssembly(typeof(BoothsDbContext).Assembly.FullName);
                    sqlOptions.EnableRetryOnFailure(maxRetryCount: 3);
                });
                options.ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.PendingModelChangesWarning));
            });
        }

        // ASP.NET Core Identity configuration
        services.AddIdentity<ApplicationUser, ApplicationRole>(options =>
        {
            // Password policy
            options.Password.RequireDigit = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireUppercase = true;
            options.Password.RequireNonAlphanumeric = true;
            options.Password.RequiredLength = 8;

            // Lockout policy (5 attempts, 15 minutes)
            options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.AllowedForNewUsers = true;

            // User policy
            options.User.RequireUniqueEmail = true;
        })
        .AddEntityFrameworkStores<BoothsDbContext>()
        .AddDefaultTokenProviders();

        // JWT Settings
        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));

        // Core Repositories & Content Services
        services.AddScoped<IExhibitionRepository, ExhibitionRepository>();
        services.AddScoped<IVenueRepository, VenueRepository>();
        services.AddScoped<ISectorRepository, SectorRepository>();
        services.AddScoped<IVisitorServiceRepository, VisitorServiceRepository>();
        services.AddScoped<ISiteContentService, SiteContentService>();
        services.AddScoped<IImageProcessingService, ImageProcessingService>();
        services.AddScoped<IAboutPageService, AboutPageService>();
        services.AddScoped<ISiteSettingsService, SiteSettingsService>();
        services.AddScoped<IHomeSectionsService, HomeSectionsService>();
        services.AddScoped<IServicePagesService, ServicePagesService>();
        services.AddScoped<ILegalPagesService, LegalPagesService>();
        services.AddSingleton<ILegalPageHtmlSanitizer, LegalPageHtmlSanitizer>();

        // Storage & Services
        services.AddMemoryCache();
        services.TryAddSingleton(TimeProvider.System);
        services.AddSingleton<IStatsCache, InMemoryStatsCache>();
        services.AddScoped<IAdminStatisticsService, AdminStatisticsService>();
        services.AddScoped<IFileStorageService, LocalFileStorageService>();
        services.AddSingleton<IHtmlSanitizerService, HtmlSanitizerService>();
        services.AddScoped<IEmailSender, ConsoleEmailSender>();

        // Security & Auth Services
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<ISecurityAuditService, SecurityAuditService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IAdminUserService, AdminUserService>();
        services.AddScoped<IMeService, MeService>();

        return services;
    }
}
