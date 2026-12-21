using System.Security.Claims;
using Booths.Application.Auth.Constants;
using Booths.Application.SiteContent.Dtos;
using Booths.Application.SiteContent.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace Booths.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/site")]
[Authorize(Policy = Permissions.SiteContent.Manage)]
[Produces("application/json")]
public class AdminSiteContentController : ControllerBase
{
    private readonly ISiteContentService _siteContentService;
    private readonly IValidator<UpdateHeroRequest> _validator;
    private readonly IOutputCacheStore _outputCache;

    public AdminSiteContentController(
        ISiteContentService siteContentService,
        IValidator<UpdateHeroRequest> validator,
        IOutputCacheStore outputCache)
    {
        _siteContentService = siteContentService;
        _validator = validator;
        _outputCache = outputCache;
    }

    /// <summary>
    /// Gets all translations of the Hero section for editing in the Admin Dashboard.
    /// </summary>
    [HttpGet("hero")]
    [ProducesResponseType(typeof(AdminHeroDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminHeroDto>> GetHero(CancellationToken cancellationToken)
    {
        var hero = await _siteContentService.GetAdminHeroAsync(cancellationToken);
        return Ok(hero);
    }

    /// <summary>
    /// Updates the Hero section texts across supported languages (ar, en, tr) and the selected Hero exhibition.
    /// </summary>
    [HttpPut("hero")]
    [ProducesResponseType(typeof(AdminHeroDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AdminHeroDto>> UpdateHero(
        [FromBody] UpdateHeroRequest request,
        CancellationToken cancellationToken)
    {
        var validationResult = await _validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            foreach (var error in validationResult.Errors)
            {
                ModelState.AddModelError(error.PropertyName, error.ErrorMessage);
            }
            return ValidationProblem(ModelState);
        }

        var adminEmail = User.FindFirstValue(ClaimTypes.Email) ?? User.Identity?.Name;
        var updated = await _siteContentService.UpdateHeroAsync(request, adminEmail, cancellationToken);
        await _outputCache.EvictByTagAsync("exhibitions", cancellationToken);
        return Ok(updated);
    }
}
