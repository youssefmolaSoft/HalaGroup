using System.Net;
using System.Net.Http.Json;
using Booths.Application.Auth.Dtos;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace Booths.IntegrationTests;

public class RateLimitingWebApplicationFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("UseInMemoryDatabase", "true");
        builder.UseSetting("InMemoryDatabaseName", "RateLimitTestDb_" + Guid.NewGuid());
        builder.ConfigureAppConfiguration((context, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["UseInMemoryDatabase"] = "true",
                ["InMemoryDatabaseName"] = "RateLimitTestDb_" + Guid.NewGuid(),
                ["RateLimiting:LoginPermitLimit"] = "2" // Strictly 2 requests allowed
            });
        });
    }
}

public class RateLimitingIntegrationTests : IClassFixture<RateLimitingWebApplicationFactory>
{
    private readonly HttpClient _client;

    public RateLimitingIntegrationTests(RateLimitingWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Login_WhenThresholdExceeded_Returns429TooManyRequests()
    {
        var req = new LoginRequest("test@test.com", "WrongPassword123!");

        // Request 1: allowed (401 invalid credentials)
        var res1 = await _client.PostAsJsonAsync("/api/v1/auth/login", req);
        res1.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // Request 2: allowed (401 invalid credentials)
        var res2 = await _client.PostAsJsonAsync("/api/v1/auth/login", req);
        res2.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // Request 3: EXCEEDS LIMIT (strictly 2 per window) -> 429 Too Many Requests!
        var res3 = await _client.PostAsJsonAsync("/api/v1/auth/login", req);
        res3.StatusCode.Should().Be(HttpStatusCode.TooManyRequests);
    }
}
