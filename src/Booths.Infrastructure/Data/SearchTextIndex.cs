using Booths.Application.Common.Helpers;
using Booths.Domain.Entities;
using Booths.Domain.Entities.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.Extensions.Logging;

namespace Booths.Infrastructure.Data;

internal sealed class SearchTextIndex(BoothsDbContext db)
{
    internal const int MaxLength = 4000;
    internal const string Text = "SearchText";
    internal const string City = "SearchCity";
    internal const string Country = "SearchCountry";

    internal static void Configure(ModelBuilder model, bool sqlServer)
    {
        ConfigureColumn<Exhibition>(Text);
        ConfigureColumn<Venue>(Text);
        ConfigureColumn<Sector>(Text);
        ConfigureColumn<ApplicationUser>(Text);
        ConfigureColumn<VenueTranslation>(City);
        ConfigureColumn<VenueTranslation>(Country);

        void ConfigureColumn<TEntity>(string name) where TEntity : class
        {
            var property = model.Entity<TEntity>().Property<string>(name).IsRequired()
                .IsUnicode().HasMaxLength(MaxLength).HasDefaultValue("");
            if (sqlServer) property.UseCollation("Latin1_General_100_BIN2");
            property.Metadata.SetAfterSaveBehavior(PropertySaveBehavior.Ignore);
        }
    }

    internal sealed record Changes(
        HashSet<Guid> Exhibitions, HashSet<Guid> Venues, HashSet<Guid> Sectors, HashSet<Guid> Users)
    {
        internal bool HasChanges => Exhibitions.Count + Venues.Count + Sectors.Count + Users.Count > 0;
    }

    internal static Changes Capture(ChangeTracker tracker)
    {
        var changes = new Changes([], [], [], []);
        foreach (var entry in tracker.Entries())
        {
            if (entry.State is EntityState.Unchanged or EntityState.Detached) continue;
            switch (entry.Entity)
            {
                case Exhibition exhibition when Changed(entry, nameof(Exhibition.VenueId), nameof(Exhibition.OrganizerName)):
                    changes.Exhibitions.Add(exhibition.Id);
                    break;
                case ExhibitionTranslation translation:
                    changes.Exhibitions.Add(translation.ExhibitionId);
                    break;
                case ExhibitionSector link:
                    changes.Exhibitions.Add(link.ExhibitionId);
                    break;
                case Venue venue when Changed(entry, nameof(Venue.WebsiteUrl)):
                    changes.Venues.Add(venue.Id);
                    break;
                case VenueTranslation translation:
                    changes.Venues.Add(translation.VenueId);
                    break;
                case Sector sector when entry.State == EntityState.Added:
                    changes.Sectors.Add(sector.Id);
                    break;
                case SectorTranslation translation:
                    changes.Sectors.Add(translation.SectorId);
                    break;
                case ApplicationUser user when Changed(entry, nameof(ApplicationUser.FullName), nameof(ApplicationUser.Email)):
                    changes.Users.Add(user.Id);
                    break;
            }
        }
        return changes;
    }

    internal static void InitializeNonRelationalDefaults(ChangeTracker tracker)
    {
        foreach (var entry in tracker.Entries().Where(e => e.State == EntityState.Added))
        {
            foreach (var property in entry.Properties.Where(p => p.Metadata.Name is Text or City or Country &&
                         p.Metadata.IsShadowProperty() && p.CurrentValue is null))
            {
                property.CurrentValue = string.Empty;
            }
        }
    }

    private static bool Changed(EntityEntry entry, params string[] properties) =>
        entry.State == EntityState.Added ||
        (entry.State == EntityState.Modified && properties.Any(name =>
        {
            var property = entry.Property(name);
            return property.IsModified && !Equals(property.OriginalValue, property.CurrentValue);
        }));

    internal async Task RefreshAsync(Changes changes, CancellationToken cancellationToken)
    {
        var venues = changes.Venues.ToArray();
        var sectors = changes.Sectors.ToArray();
        var users = changes.Users.ToArray();
        var exhibitions = new HashSet<Guid>(changes.Exhibitions);

        if (venues.Length > 0)
        {
            var dependentIds = await db.Exhibitions.Where(e => venues.Contains(e.VenueId))
                .Select(e => e.Id).ToListAsync(cancellationToken);
            exhibitions.UnionWith(dependentIds);
            foreach (var batch in venues.Chunk(200))
                await RefreshVenuesAsync(db.Venues.Where(v => batch.Contains(v.Id)), cancellationToken);
        }
        if (sectors.Length > 0)
        {
            var dependentIds = await db.ExhibitionSectors.Where(link => sectors.Contains(link.SectorId))
                .Select(link => link.ExhibitionId).Distinct().ToListAsync(cancellationToken);
            exhibitions.UnionWith(dependentIds);
            foreach (var batch in sectors.Chunk(200))
                await RefreshSectorsAsync(db.Sectors.Where(s => batch.Contains(s.Id)), cancellationToken);
        }
        foreach (var batch in users.Chunk(200))
            await RefreshUsersAsync(db.Users.Where(u => batch.Contains(u.Id)), cancellationToken);
        foreach (var batch in exhibitions.Chunk(200))
            await RefreshExhibitionsAsync(db.Exhibitions.Where(e => batch.Contains(e.Id)), cancellationToken);
    }

    internal async Task<int> BackfillAsync(CancellationToken cancellationToken)
    {
        var updates = 0;
        updates += await RunBatchesAsync(db.Venues, q => RefreshVenuesAsync(q, cancellationToken), cancellationToken);
        updates += await RunBatchesAsync(db.Sectors, q => RefreshSectorsAsync(q, cancellationToken), cancellationToken);
        updates += await RunBatchesAsync(db.Users, q => RefreshUsersAsync(q, cancellationToken), cancellationToken);
        updates += await RunBatchesAsync(db.Exhibitions, q => RefreshExhibitionsAsync(q, cancellationToken), cancellationToken);
        return updates;
    }

    private static async Task<int> RunBatchesAsync<TEntity>(IQueryable<TEntity> query,
        Func<IQueryable<TEntity>, Task<int>> refresh, CancellationToken cancellationToken) where TEntity : class
    {
        var ids = await query.Select(e => EF.Property<Guid>(e, "Id")).ToListAsync(cancellationToken);
        var updates = 0;
        foreach (var batch in ids.Chunk(200))
            updates += await refresh(query.Where(e => batch.Contains(EF.Property<Guid>(e, "Id"))));
        return updates;
    }

    private async Task<int> RefreshExhibitionsAsync(IQueryable<Exhibition> query, CancellationToken cancellationToken)
    {
        var events = await query.AsNoTracking().AsSplitQuery()
            .Select(e => new
            {
                e.Id, e.OrganizerName, Current = EF.Property<string>(e, Text),
                Translations = e.Translations.OrderBy(t => t.Locale).Select(t => new { t.Name, t.ShortDescription }).ToList(),
                Locations = e.Venue.Translations.OrderBy(t => t.Locale).Select(t => new { t.Name, t.City, t.Country }).ToList(),
                Sectors = e.ExhibitionSectors.OrderBy(es => es.SectorId)
                    .SelectMany(es => es.Sector.Translations.OrderBy(t => t.Locale))
                    .Select(t => new { t.SectorId, t.Locale, t.Name }).ToList()
            }).ToListAsync(cancellationToken);

        var updates = 0;
        foreach (var e in events)
        {
            var parts = e.Translations.SelectMany(t => new[] { t.Name, t.ShortDescription })
                .Append(e.OrganizerName)
                .Concat(e.Locations.SelectMany(t => new[] { t.Name, t.City, t.Country }))
                .Concat(e.Sectors.OrderBy(t => t.SectorId).ThenBy(t => t.Locale, StringComparer.Ordinal).Select(t => t.Name));
            updates += await UpdateAsync(db.Exhibitions.Where(item => item.Id == e.Id),
                Text, e.Id, e.Current, parts, cancellationToken);
        }
        return updates;
    }

    private async Task<int> RefreshVenuesAsync(IQueryable<Venue> query, CancellationToken cancellationToken)
    {
        var venues = await query.AsNoTracking().Select(v => new
        {
            v.Id, v.WebsiteUrl, Current = EF.Property<string>(v, Text),
            Translations = v.Translations.OrderBy(t => t.Locale).Select(t => new
            {
                t.Id, t.Name, t.Address, t.City, t.Country,
                SearchCity = EF.Property<string>(t, City), SearchCountry = EF.Property<string>(t, Country)
            }).ToList()
        }).ToListAsync(cancellationToken);

        var updates = 0;
        foreach (var v in venues)
        {
            var parts = v.Translations.SelectMany(t => new[] { t.Name, t.Address, t.City, t.Country }).Append(v.WebsiteUrl);
            updates += await UpdateAsync(db.Venues.Where(item => item.Id == v.Id), Text, v.Id, v.Current, parts, cancellationToken);
            foreach (var t in v.Translations)
            {
                var translation = db.VenueTranslations.Where(item => item.Id == t.Id);
                updates += await UpdateAsync(translation, City, t.Id, t.SearchCity, [t.City], cancellationToken);
                updates += await UpdateAsync(translation, Country, t.Id, t.SearchCountry, [t.Country], cancellationToken);
            }
        }
        return updates;
    }

    private async Task<int> RefreshSectorsAsync(IQueryable<Sector> query, CancellationToken cancellationToken)
    {
        var sectors = await query.AsNoTracking().Select(s => new
        {
            s.Id, Current = EF.Property<string>(s, Text),
            Translations = s.Translations.OrderBy(t => t.Locale).Select(t => new { t.Name, t.Slug }).ToList()
        }).ToListAsync(cancellationToken);

        var updates = 0;
        foreach (var s in sectors)
            updates += await UpdateAsync(db.Sectors.Where(item => item.Id == s.Id), Text, s.Id, s.Current,
                s.Translations.SelectMany(t => new[] { t.Name, t.Slug }), cancellationToken);
        return updates;
    }

    private async Task<int> RefreshUsersAsync(IQueryable<ApplicationUser> query, CancellationToken cancellationToken)
    {
        var users = await query.AsNoTracking().Select(u => new
        {
            u.Id, u.FullName, u.Email, Current = EF.Property<string>(u, Text)
        }).ToListAsync(cancellationToken);

        var updates = 0;
        foreach (var u in users)
            updates += await UpdateAsync(db.Users.Where(item => item.Id == u.Id), Text, u.Id, u.Current,
                [u.FullName, u.Email], cancellationToken);
        return updates;
    }

    private async Task<int> UpdateAsync<TEntity>(IQueryable<TEntity> row, string column, Guid id, string previous,
        IEnumerable<string?> parts, CancellationToken cancellationToken) where TEntity : class
    {
        var text = SearchNormalizer.Normalize(string.Join(" ", parts));
        if (text.Length > MaxLength)
        {
            db.GetService<ILoggerFactory>().CreateLogger<SearchTextIndex>().LogWarning(
                "Truncated {EntityType} {EntityId} {Column} from {Length} characters to the {MaxLength}-character limit.",
                typeof(TEntity).Name, id, column, text.Length, MaxLength);
            text = SearchNormalizer.Truncate(text, MaxLength);
        }
        if (string.Equals(text, previous, StringComparison.Ordinal)) return 0;

        if (db.Database.IsRelational())
            return await row.ExecuteUpdateAsync(update => update.SetProperty(e => EF.Property<string>(e, column), text), cancellationToken);

        var entity = await row.FirstAsync(cancellationToken);
        db.Entry(entity).Property<string>(column).CurrentValue = text;
        return 1;
    }
}
