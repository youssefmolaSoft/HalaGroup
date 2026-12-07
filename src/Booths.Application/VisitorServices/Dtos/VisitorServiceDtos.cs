namespace Booths.Application.VisitorServices.Dtos;

public record VisitorServicePublicDto(
    Guid Id,
    string Name,
    string Slug,
    string? Description,
    string? IconUrl
);

public class VisitorServiceBriefDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? Description { get; set; }
    public string? IconUrl { get; set; }
}

public record VisitorServiceTranslationDto(
    string? Locale,
    string? Name,
    string? Description
);

public record AdminVisitorServiceDto(
    Guid Id,
    string Slug,
    string? IconUrl,
    int DisplayOrder,
    bool IsActive,
    string Name,
    string? Description,
    IReadOnlyList<VisitorServiceTranslationDto> Translations,
    DateTime CreatedAtUtc,
    DateTime? LastModifiedAtUtc
);

public record CreateVisitorServiceRequest(
    string? Slug,
    string? IconUrl,
    int DisplayOrder,
    List<VisitorServiceTranslationDto>? Translations,
    bool? IsActive = null
);

public record UpdateVisitorServiceRequest(
    string? Slug,
    string? IconUrl,
    int DisplayOrder,
    bool? IsActive,
    List<VisitorServiceTranslationDto>? Translations
);

public record VisitorServiceOrderItemDto(
    Guid Id,
    int DisplayOrder
);

public record ReorderVisitorServicesRequest(
    List<VisitorServiceOrderItemDto> Items
);
