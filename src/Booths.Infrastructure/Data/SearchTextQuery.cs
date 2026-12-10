using Booths.Application.Common.Helpers;
using Microsoft.EntityFrameworkCore;

namespace Booths.Infrastructure.Data;

internal static class SearchTextQuery
{
    internal static IQueryable<TEntity> MatchSearchText<TEntity>(
        this IQueryable<TEntity> query, string? search, string column = SearchTextIndex.Text)
        where TEntity : class
    {
        if (search is null) return query;

        var tokens = SearchNormalizer.Tokenize(search);
        if (tokens.Length == 0) return query.Where(_ => false);

        foreach (var token in tokens)
        {
            var pattern = SearchLikePattern.Contains(token);
            query = query.Where(e => EF.Functions.Like(EF.Property<string>(e, column), pattern, SearchLikePattern.Escape));
        }
        return query;
    }
}
