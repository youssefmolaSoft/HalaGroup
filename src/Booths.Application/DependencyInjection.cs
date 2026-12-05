using System.Reflection;
using Booths.Application.Exhibitions.Interfaces;
using Booths.Application.Exhibitions.Services;
using Booths.Application.Sectors.Interfaces;
using Booths.Application.Sectors.Services;
using Booths.Application.Venues.Interfaces;
using Booths.Application.Venues.Services;
using Booths.Application.VisitorServices.Interfaces;
using Booths.Application.VisitorServices.Services;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());
        services.AddScoped<IExhibitionService, ExhibitionService>();
        services.AddScoped<IVenueService, VenueService>();
        services.AddScoped<ISectorService, SectorService>();
        services.AddScoped<IVisitorServiceService, VisitorServiceService>();

        return services;
    }
}
