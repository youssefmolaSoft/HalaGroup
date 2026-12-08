using System.Collections.Concurrent;
using Booths.Application.Statistics.Interfaces;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Primitives;

namespace Booths.Infrastructure.Services;

public sealed class InMemoryStatsCache : IStatsCache
{
    private readonly IMemoryCache _memoryCache;
    private readonly object _tagLock = new();
    private readonly Dictionary<string, CancellationTokenSource> _tagTokens = new(StringComparer.Ordinal);
    private readonly ConcurrentDictionary<string, SemaphoreSlim> _keyLocks = new(StringComparer.Ordinal);

    public InMemoryStatsCache(IMemoryCache memoryCache)
    {
        _memoryCache = memoryCache;
    }

    public async Task<T> GetOrCreateAsync<T>(
        string key,
        TimeSpan ttl,
        IEnumerable<string> tags,
        Func<CancellationToken, Task<T>> factory,
        CancellationToken cancellationToken = default)
    {
        if (_memoryCache.TryGetValue(key, out T? existing) && existing is not null)
        {
            return existing;
        }

        var keyLock = _keyLocks.GetOrAdd(key, _ => new SemaphoreSlim(1, 1));
        await keyLock.WaitAsync(cancellationToken);
        try
        {
            if (_memoryCache.TryGetValue(key, out existing) && existing is not null)
            {
                return existing;
            }

            // Capture tag tokens BEFORE computing so concurrent invalidations during factory execution
            // prevent stale results from remaining cached.
            var distinctTags = tags.Distinct(StringComparer.Ordinal).ToList();
            List<CancellationToken> tagTokens;
            lock (_tagLock)
            {
                tagTokens = new List<CancellationToken>(distinctTags.Count);
                foreach (var tag in distinctTags)
                {
                    if (!_tagTokens.TryGetValue(tag, out var cts))
                    {
                        cts = new CancellationTokenSource();
                        _tagTokens[tag] = cts;
                    }
                    tagTokens.Add(cts.Token);
                }
            }

            var value = await factory(cancellationToken);

            if (tagTokens.Any(t => t.IsCancellationRequested))
            {
                return value;
            }

            var options = new MemoryCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = ttl
            };

            foreach (var token in tagTokens)
            {
                options.AddExpirationToken(new CancellationChangeToken(token));
            }

            _memoryCache.Set(key, value, options);
            return value;
        }
        finally
        {
            keyLock.Release();
        }
    }

    public void InvalidateTags(params string[] tags)
    {
        var toCancel = new List<CancellationTokenSource>();
        lock (_tagLock)
        {
            foreach (var tag in tags)
            {
                if (string.IsNullOrWhiteSpace(tag)) continue;
                if (_tagTokens.TryGetValue(tag, out var existing))
                {
                    toCancel.Add(existing);
                }
                _tagTokens[tag] = new CancellationTokenSource();
            }
        }

        foreach (var cts in toCancel)
        {
            try
            {
                cts.Cancel();
            }
            catch (ObjectDisposedException)
            {
                // Ignore if already disposed
            }
        }
    }
}
