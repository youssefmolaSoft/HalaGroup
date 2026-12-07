using Booths.Application.Auth.Constants;
using Booths.Application.Common.Helpers;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/localization")]
[Authorize(Policy = Permissions.SiteContent.Manage)]
[Produces("application/json")]
public class AdminLocalizationReportController : ControllerBase
{
    private readonly BoothsDbContext _context;

    public AdminLocalizationReportController(BoothsDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Read-only report listing published/active records that currently lack an Arabic ('ar') translation.
    /// </summary>
    [HttpGet("missing-arabic-report")]
    public async Task<IActionResult> GetMissingArabicReport(CancellationToken cancellationToken)
    {
        var ar = LocaleHelper.PrimaryDefaultLocale;

        var exhibitions = await _context.Exhibitions
            .AsNoTracking()
            .Where(e => e.Status == ExhibitionStatus.Published &&
                        !e.Translations.Any(t => t.Locale == ar && !string.IsNullOrWhiteSpace(t.Name)))
            .Select(e => new MissingArabicItemDto(
                e.Id,
                e.Type == ExhibitionType.Conference ? "Conference" : "Exhibition",
                e.Translations.Select(t => t.Name).FirstOrDefault() ?? e.Id.ToString(),
                e.Translations.Select(t => t.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var servicePages = await _context.ServicePages
            .AsNoTracking()
            .Where(s => s.IsPublished &&
                        !s.Translations.Any(t => t.Locale == ar && !string.IsNullOrWhiteSpace(t.Title)))
            .Select(s => new MissingArabicItemDto(
                s.Id,
                "ServicePage",
                s.Translations.Select(t => t.Title).FirstOrDefault() ?? s.Slug,
                s.Translations.Select(t => t.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var sectors = await _context.Sectors
            .AsNoTracking()
            .Where(s => !s.Translations.Any(t => t.Locale == ar && !string.IsNullOrWhiteSpace(t.Name)))
            .Select(s => new MissingArabicItemDto(
                s.Id,
                "Sector",
                s.Translations.Select(t => t.Name).FirstOrDefault() ?? s.Id.ToString(),
                s.Translations.Select(t => t.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var venues = await _context.Venues
            .AsNoTracking()
            .Where(v => !v.Translations.Any(t => t.Locale == ar && !string.IsNullOrWhiteSpace(t.Name)))
            .Select(v => new MissingArabicItemDto(
                v.Id,
                "Venue",
                v.Translations.Select(t => t.Name).FirstOrDefault() ?? v.Id.ToString(),
                v.Translations.Select(t => t.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var visitorServices = await _context.VisitorServices
            .AsNoTracking()
            .Where(vs => vs.IsActive &&
                         !vs.Translations.Any(t => t.Locale == ar && !string.IsNullOrWhiteSpace(t.Name)))
            .Select(vs => new MissingArabicItemDto(
                vs.Id,
                "VisitorService",
                vs.Translations.Select(t => t.Name).FirstOrDefault() ?? vs.Id.ToString(),
                vs.Translations.Select(t => t.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var testimonials = await _context.Testimonials
            .AsNoTracking()
            .Where(t => t.IsActive &&
                        !t.Translations.Any(tr => tr.Locale == ar && !string.IsNullOrWhiteSpace(tr.Quote)))
            .Select(t => new MissingArabicItemDto(
                t.Id,
                "Testimonial",
                t.AuthorName ?? t.Id.ToString(),
                t.Translations.Select(tr => tr.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var galleryImages = await _context.GalleryImages
            .AsNoTracking()
            .Where(g => g.IsActive &&
                        !g.Translations.Any(tr => tr.Locale == ar && !string.IsNullOrWhiteSpace(tr.AltText)))
            .Select(g => new MissingArabicItemDto(
                g.Id,
                "GalleryImage",
                g.ImageUrl,
                g.Translations.Select(tr => tr.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var statItems = await _context.HomeStatItems
            .AsNoTracking()
            .Where(st => st.IsVisible &&
                         !st.Translations.Any(tr => tr.Locale == ar && !string.IsNullOrWhiteSpace(tr.Label)))
            .Select(st => new MissingArabicItemDto(
                st.Id,
                "HomeStatItem",
                $"{st.Value}{st.Suffix}",
                st.Translations.Select(tr => tr.Locale).ToList()))
            .ToListAsync(cancellationToken);

        var allMissing = exhibitions
            .Concat(servicePages)
            .Concat(sectors)
            .Concat(venues)
            .Concat(visitorServices)
            .Concat(testimonials)
            .Concat(galleryImages)
            .Concat(statItems)
            .ToList();

        return Ok(new
        {
            primaryLocale = ar,
            totalMissingCount = allMissing.Count,
            byEntity = new
            {
                exhibitionsAndConferences = exhibitions.Count,
                servicePages = servicePages.Count,
                sectors = sectors.Count,
                venues = venues.Count,
                visitorServices = visitorServices.Count,
                testimonials = testimonials.Count,
                galleryImages = galleryImages.Count,
                statItems = statItems.Count
            },
            items = allMissing
        });
    }

    public sealed record MissingArabicItemDto(
        Guid Id,
        string EntityType,
        string FallbackLabel,
        IReadOnlyList<string> AvailableLocales);
}
