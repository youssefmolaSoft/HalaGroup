using Booths.Domain.Enums;

namespace Booths.Application.Common.Models;

public class ExhibitionFilterParams
{
    private const int MaxPageSize = 50;
    private int _pageSize = 10;

    public int PageNumber { get; set; } = 1;

    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = value > MaxPageSize ? MaxPageSize : (value < 1 ? 1 : value);
    }

    public ExhibitionType? Type { get; set; }
    public Guid? SectorId { get; set; }
    public string? SectorSlug { get; set; }
    public string? Country { get; set; }
    public string? City { get; set; }
    public int? Year { get; set; }
    public DateOnly? StartDateFrom { get; set; }
    public DateOnly? StartDateTo { get; set; }
    public TemporalStatus? TemporalStatus { get; set; }
    public bool? IsFeatured { get; set; }
    public string? Search { get; set; }
    public string? SortDirection { get; set; } // "asc" (default) | "desc"
}

public class AdminExhibitionFilterParams
{
    private const int MaxPageSize = 100;
    private int _pageSize = 10;

    public int PageNumber { get; set; } = 1;

    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = value > MaxPageSize ? MaxPageSize : (value < 1 ? 1 : value);
    }

    public ExhibitionType? Type { get; set; }
    public ExhibitionStatus? Status { get; set; }
    public Guid? SectorId { get; set; }
    public string? Search { get; set; }
    public string? Country { get; set; }
    public string? City { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
}
