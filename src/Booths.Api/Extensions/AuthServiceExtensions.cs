using System.Text;
using System.Threading.RateLimiting;
using Booths.Application.Auth.Constants;
using Booths.Application.Common.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

namespace Booths.Api.Extensions;

public static class AuthServiceExtensions
{
    public static IServiceCollection AddAppAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        var jwtSettings = configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>()
            ?? throw new InvalidOperationException("JwtSettings section is missing in configuration.");

        var key = Encoding.UTF8.GetBytes(jwtSettings.Secret);

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.RequireHttpsMetadata = false; // set to true in production via pipeline
            options.SaveToken = true;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(key),
                ValidateIssuer = true,
                ValidIssuer = jwtSettings.Issuer,
                ValidateAudience = true,
                ValidAudience = jwtSettings.Audience,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromSeconds(30) // strict clock skew
            };

            options.Events = new JwtBearerEvents
            {
                OnChallenge = context =>
                {
                    context.HandleResponse();
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    context.Response.ContentType = "application/problem+json";
                    return context.Response.WriteAsync("{\"status\":401,\"title\":\"Unauthorized\",\"detail\":\"رمز الدخول غير صالح أو انتهت صلاحيته.\"}");
                },
                OnForbidden = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status403Forbidden;
                    context.Response.ContentType = "application/problem+json";
                    return context.Response.WriteAsync("{\"status\":403,\"title\":\"Forbidden\",\"detail\":\"ليس لديك الصلاحيات الكافية لتنفيذ هذا الإجراء.\"}");
                }
            };
        });

        return services;
    }

    public static IServiceCollection AddAppAuthorization(this IServiceCollection services)
    {
        services.AddAuthorization(options =>
        {
            foreach (var permission in Permissions.All)
            {
                options.AddPolicy(permission, policy => policy.RequireClaim("permission", permission));
            }
        });

        return services;
    }

    public static IServiceCollection AddAppRateLimiting(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, token) =>
            {
                context.HttpContext.Response.ContentType = "application/problem+json";
                await context.HttpContext.Response.WriteAsync(
                    "{\"status\":429,\"title\":\"Too Many Requests\",\"detail\":\"تم تجاوز الحد المسموح به من الطلبات. يرجى الانتظار قليلاً قبل المحاولة مجدداً.\"}",
                    token);
            };

            // Login Rate Limiter
            options.AddPolicy("auth-login", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:LoginPermitLimit") ?? 5;

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });

            // Change Password Rate Limiter
            options.AddPolicy("auth-change-password", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:ChangePasswordPermitLimit") ?? 5;
                var key = httpContext.User?.Identity?.Name ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: key,
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });

            // Avatar Upload Rate Limiter
            options.AddPolicy("me-avatar", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:AvatarUploadPermitLimit") ?? 10;
                var key = httpContext.User?.Identity?.Name ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: key,
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });

            // Refresh Rate Limiter
            options.AddPolicy("auth-refresh", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:RefreshPermitLimit") ?? 20;

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });

            // Forgot-Password Rate Limiter
            options.AddPolicy("auth-forgot", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:ForgotPermitLimit") ?? 3;

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(15),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });

            // About Page Media Upload Rate Limiter
            options.AddPolicy("about-media-upload", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:AboutUploadPermitLimit") ?? 20;
                var key = httpContext.User?.Identity?.Name ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: key,
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });

            // Legal Pages Admin Rate Limiter
            options.AddPolicy("legal-pages-admin", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:LegalPagesAdminPermitLimit") ?? 60;
                var key = httpContext.User?.Identity?.Name ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: key,
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });

            // Legal Pages Public Rate Limiter
            options.AddPolicy("legal-pages-public", httpContext =>
            {
                var cfg = httpContext.RequestServices.GetRequiredService<IConfiguration>();
                var permitLimit = cfg.GetValue<int?>("RateLimiting:LegalPagesPublicPermitLimit") ?? 120;

                return RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
            });
        });

        return services;
    }

    public static IServiceCollection AddAppSwaggerWithJwt(this IServiceCollection services)
    {
        services.AddSwaggerGen(c =>
        {
            c.SwaggerDoc("v1", new OpenApiInfo { Title = "Booths Exhibitions & Admin API", Version = "v1" });

            c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Description = "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\"",
                Name = "Authorization",
                In = ParameterLocation.Header,
                Type = SecuritySchemeType.ApiKey,
                Scheme = "Bearer"
            });

            c.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                        {
                            Type = ReferenceType.SecurityScheme,
                            Id = "Bearer"
                        }
                    },
                    Array.Empty<string>()
                }
            });
        });

        return services;
    }
}
