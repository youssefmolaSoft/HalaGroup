namespace Booths.Application.Exhibitions.Dtos.Public;

public class FilterSectorOptionDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public string? IconUrl { get; set; }
    public int Count { get; set; }
}

public class FilterCityOptionDto
{
    public string City { get; set; } = null!;
    public string? Country { get; set; }
    public int Count { get; set; }
}

public class PublicExhibitionFiltersDto
{
    public List<string> Countries { get; set; } = new();
    public Dictionary<string, List<string>> CitiesByCountry { get; set; } = new();
    public List<int> Years { get; set; } = new();
    public List<FilterSectorOptionDto> Sectors { get; set; } = new();
    public List<FilterCityOptionDto> Cities { get; set; } = new();
    public Dictionary<string, int> CountryCounts { get; set; } = new();
    public Dictionary<int, int> YearCounts { get; set; } = new();
}
