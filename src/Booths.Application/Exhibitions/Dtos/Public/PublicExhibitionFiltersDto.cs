namespace Booths.Application.Exhibitions.Dtos.Public;

public class PublicExhibitionFiltersDto
{
    public List<string> Countries { get; set; } = new();
    public Dictionary<string, List<string>> CitiesByCountry { get; set; } = new();
    public List<int> Years { get; set; } = new();
}
