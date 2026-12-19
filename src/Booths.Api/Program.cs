using Booths.Api.Caching;
using Booths.Api.Extensions;
using Booths.Api.Middleware;
using Booths.Application;
using Booths.Infrastructure;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Data.Seed;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

const string backfillSearchCommand = "--backfill-search";
var backfillSearch = args.Contains(backfillSearchCommand, StringComparer.Ordinal);
var builder = WebApplication.CreateBuilder(args.Where(arg => arg != backfillSearchCommand).ToArray());

// Ensure wwwroot exists and is set as WebRootPath
if (string.IsNullOrEmpty(builder.Environment.WebRootPath))
{
    builder.Environment.WebRootPath = Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
}
if (!Directory.Exists(builder.Environment.WebRootPath))
{
    Directory.CreateDirectory(builder.Environment.WebRootPath);
}

// 1. Controllers & API Explorer
builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var sanitizedErrors = new Dictionary<string, string[]>();
            foreach (var entry in context.ModelState)
            {
                if (entry.Value?.Errors.Count > 0)
                {
                    var key = string.IsNullOrWhiteSpace(entry.Key) ? "request" : entry.Key;
                    var messages = entry.Value.Errors
                        .Select(e =>
                        {
                            var msg = e.ErrorMessage;
                            if (string.IsNullOrWhiteSpace(msg) ||
                                msg.Contains("Booths.", StringComparison.Ordinal) ||
                                msg.Contains("System.", StringComparison.Ordinal) ||
                                msg.Contains("The JSON value could not be converted", StringComparison.OrdinalIgnoreCase) ||
                                msg.Contains("$.", StringComparison.Ordinal))
                            {
                                return "صيغة البيانات المرسلة غير صالحة.";
                            }
                            return msg;
                        })
                        .Distinct()
                        .ToArray();
                    sanitizedErrors[key] = messages;
                }
            }

            var problemDetails = new Microsoft.AspNetCore.Mvc.ValidationProblemDetails(sanitizedErrors)
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Validation Failed",
                Detail = "صيغة البيانات المرسلة غير صالحة.",
                Instance = context.HttpContext.Request.Path
            };
            return new Microsoft.AspNetCore.Mvc.BadRequestObjectResult(problemDetails);
        };
    });
builder.Services.AddEndpointsApiExplorer();

// 2. Swagger with JWT Support
builder.Services.AddAppSwaggerWithJwt();

// 3. Localization
builder.Services.AddAppLocalization();

// 4. Application & Infrastructure Layers
builder.Services.AddApplicationServices();
builder.Services.AddInfrastructureServices(builder.Configuration);

// 5. Authentication & Authorization Policies
builder.Services.AddAppAuthentication(builder.Configuration);
builder.Services.AddAppAuthorization();

// 6. Built-in ASP.NET Core Rate Limiting & Output Cache
builder.Services.AddAppRateLimiting(builder.Configuration);
builder.Services.AddOutputCache(options =>
{
    options.AddPolicy("HomeSectionsPolicy", policy => policy
        .Expire(TimeSpan.FromMinutes(5))
        .SetVaryByQuery("lang")
        .SetVaryByHeader("Accept-Language")
        .Tag("home-sections", "home-services", "home-testimonials", "home-gallery", "home-cta"));

    options.AddPolicy("ServicePagesPolicy", policy => policy
        .Expire(TimeSpan.FromMinutes(5))
        .SetVaryByQuery("lang")
        .SetVaryByHeader("Accept-Language")
        .Tag("service-pages"));

    options.AddPolicy("LegalPagesPolicy", LegalPagesOutputCachePolicy.Instance);

    options.AddPolicy("SiteSettingsPolicy", policy => policy
        .Expire(TimeSpan.FromMinutes(5))
        .SetVaryByQuery("lang")
        .SetVaryByHeader("Accept-Language")
        .Tag("site-settings"));

    options.AddPolicy("TypeScopedEventsPolicy", TypeScopedEventsOutputCachePolicy.Instance);
});

// 7. CORS for Frontend (Next.js with Credentials for Cookies)
var configuredCorsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.SetIsOriginAllowed(origin =>
            {
                if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri)) return false;
                if (uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase) || uri.Host == "127.0.0.1")
                    return true;
                if (uri.Scheme == Uri.UriSchemeHttps && uri.Host.EndsWith(".vercel.app", StringComparison.OrdinalIgnoreCase))
                    return true;
                if (uri.Scheme == Uri.UriSchemeHttps &&
                    (uri.Host.Equals("halagroup.com.tr", StringComparison.OrdinalIgnoreCase) ||
                     uri.Host.EndsWith(".halagroup.com.tr", StringComparison.OrdinalIgnoreCase)))
                    return true;
                return configuredCorsOrigins.Contains(origin, StringComparer.OrdinalIgnoreCase);
            })
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

if (backfillSearch)
{
    await using var scope = app.Services.CreateAsyncScope();
    var context = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
    var updates = await context.BackfillSearchTextAsync();
    app.Logger.LogInformation("Search backfill updated {Rows} rows.", updates);
    return;
}

// 8. Global Exception Handler (ProblemDetails)
app.UseMiddleware<ExceptionHandlingMiddleware>();

// 9. CORS Middleware (before RateLimiter and OutputCache so all responses include CORS headers)
app.UseCors("AllowFrontend");

// 10. Rate Limiter & Output Cache Middleware
app.UseRateLimiter();
app.UseOutputCache();

// 11. Static Files (Serve uploaded images from wwwroot)
var webRootPath = app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
if (!Directory.Exists(webRootPath))
{
    Directory.CreateDirectory(webRootPath);
}
app.UseStaticFiles();

// 12. Localization Middleware
var locOptions = app.Services.GetRequiredService<IOptions<RequestLocalizationOptions>>();
app.UseRequestLocalization(locOptions.Value);

// 13. Authentication & Authorization
app.UseAuthentication();
app.UseAuthorization();

// 14. Swagger in Development
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Booths API v1");
    });
}

// Only apply pending EF Core migrations on startup when explicitly opted in via configuration (disabled by default during review)
var autoMigrateOnStartup = builder.Configuration.GetValue<bool>("Database:AutoMigrateOnStartup");
if (autoMigrateOnStartup && !app.Environment.IsEnvironment("Testing"))
{
    using var scope = app.Services.CreateScope();
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<BoothsDbContext>();
        if (context.Database.IsRelational() && context.Database.CanConnect())
        {
            var pending = await context.Database.GetPendingMigrationsAsync();
            if (pending.Contains("20261210132957_AddNormalizedSearchText", StringComparer.Ordinal))
            {
                app.Logger.LogInformation("Apply AddNormalizedSearchText and run --backfill-search explicitly before startup migration and seeding.");
            }
            else
            {
                await context.Database.MigrateAsync();
                await DbInitializer.SeedAsync(context);
                await DbInitializer.SeedDevelopmentVisitorServicesAsync(context);
                await DbInitializer.SeedIdentityAsync(services, builder.Configuration);
            }
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogWarning(ex, "Could not apply automatic database migrations or seed data at startup.");
    }
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
    app.UseHsts();
}

if (!app.Environment.IsEnvironment("Testing"))
{
    using var scope = app.Services.CreateScope();
    var context = scope.ServiceProvider.GetRequiredService<BoothsDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    try
    {
        if (context.Database.IsRelational() && await context.Database.CanConnectAsync())
        {
            var pending = await context.Database.GetPendingMigrationsAsync();
            if (!pending.Contains("20261210132957_AddNormalizedSearchText", StringComparer.Ordinal))
            {
                var needsBackfill =
                    await context.Exhibitions.AnyAsync(e => EF.Property<string>(e, "SearchText") == "") ||
                    await context.Venues.AnyAsync(v => EF.Property<string>(v, "SearchText") == "") ||
                    await context.Sectors.AnyAsync(s => EF.Property<string>(s, "SearchText") == "") ||
                    await context.Users.AnyAsync(u => EF.Property<string>(u, "SearchText") == "");

                if (needsBackfill)
                {
                    var updates = await context.BackfillSearchTextAsync();
                    logger.LogInformation("Startup search backfill updated {Rows} rows.", updates);
                }
            }
        }
    }
    catch (Exception ex)
    {
        logger.LogWarning(ex, "Could not run automatic search text backfill at startup.");
    }
}

app.MapControllers();

try
{
    app.Run();
}
catch (Exception ex)
{
    Console.ForegroundColor = ConsoleColor.Red;
    Console.Error.WriteLine($"[CRITICAL] Application terminated unexpectedly: {ex}");
    Console.ResetColor();
    throw;
}
finally
{
    Console.WriteLine("[INFO] Application has stopped cleanly.");
}

// Allow WebApplicationFactory to access Program for Integration Tests
public partial class Program { }
