using System.Globalization;
using Booths.Application.Common.Helpers;
using Microsoft.AspNetCore.Localization;

namespace Booths.Api.Extensions;

public static class LocalizationExtensions
{
    public static readonly string[] SupportedLocales = LocaleHelper.SupportedLocales.ToArray();
    public const string DefaultLocale = LocaleHelper.PrimaryDefaultLocale;

    public static IServiceCollection AddAppLocalization(this IServiceCollection services)
    {
        services.AddLocalization();

        services.Configure<RequestLocalizationOptions>(options =>
        {
            var supportedCultures = SupportedLocales.Select(c => new CultureInfo(c)).ToList();

            options.DefaultRequestCulture = new RequestCulture(DefaultLocale);
            options.SupportedCultures = supportedCultures;
            options.SupportedUICultures = supportedCultures;

            // Support ?lang=ar, ?locale=ar, ?culture=ar as well as Accept-Language header
            options.RequestCultureProviders = new List<IRequestCultureProvider>
            {
                new QueryStringRequestCultureProvider { QueryStringKey = "lang", UIQueryStringKey = "lang" },
                new QueryStringRequestCultureProvider { QueryStringKey = "locale", UIQueryStringKey = "locale" },
                new QueryStringRequestCultureProvider { QueryStringKey = "culture", UIQueryStringKey = "culture" },
                new AcceptLanguageHeaderRequestCultureProvider()
            };
        });

        return services;
    }
}
