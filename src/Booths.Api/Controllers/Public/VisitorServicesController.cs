using Booths.Application.VisitorServices.Dtos;
using Booths.Application.VisitorServices.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Booths.Api.Controllers.Public;

[ApiController]
[Route("api/v1/visitor-services")]
[AllowAnonymous]
[Produces("application/json")]
public class VisitorServicesController : ControllerBase
{
    private readonly IVisitorServiceService _visitorServiceService;

    public VisitorServicesController(IVisitorServiceService visitorServiceService)
    {
        _visitorServiceService = visitorServiceService;
    }

    /// <summary>
    /// Gets active visitor services ordered by DisplayOrder then Name in the requested locale (with English fallback).
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<VisitorServicePublicDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetVisitorServices(
        [FromQuery] string? lang,
        CancellationToken cancellationToken)
    {
        var locale = GetCurrentLocale(lang);
        var services = await _visitorServiceService.GetPublicVisitorServicesAsync(locale, cancellationToken);
        return Ok(services);
    }

    private string GetCurrentLocale(string? queryLang)
    {
        if (!string.IsNullOrWhiteSpace(queryLang))
        {
            return queryLang;
        }

        var headerLang = Request.Headers.AcceptLanguage.FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(headerLang))
        {
            return headerLang.Split(',')[0].Split(';')[0].Trim();
        }

        return "ar";
    }
}
