using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using Booths.Application.Common.Models;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc;

namespace Booths.IntegrationTests;

public class AuthIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public AuthIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient(new Microsoft.AspNetCore.Mvc.Testing.WebApplicationFactoryClientOptions
        {
            HandleCookies = false // We handle cookies manually to test HttpOnly headers directly
        });
    }

    [Fact]
    public async Task Login_WithValidCredentials_Returns200AndSetsHttpOnlyRefreshTokenCookie()
    {
        // Arrange
        var request = new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        body.Should().NotBeNull();
        body!.AccessToken.Should().NotBeNullOrWhiteSpace();
        body.User.Email.Should().Be("superadmin@halagroup.com");
        body.User.Roles.Should().Contain("SuperAdmin");
        body.User.Permissions.Should().NotBeEmpty();

        // Cookie validation
        response.Headers.Should().ContainKey("Set-Cookie");
        var cookieHeader = response.Headers.GetValues("Set-Cookie").First();
        cookieHeader.Should().Contain("refreshToken=");
        cookieHeader.ToLower().Should().Contain("httponly");
        cookieHeader.ToLower().Should().Contain("samesite=strict");
        cookieHeader.Should().Contain("path=/api/v1/auth/refresh");
    }

    [Fact]
    public async Task Login_WithInvalidPassword_Returns401WithGenericProblemDetails()
    {
        // Arrange
        var request = new LoginRequest("superadmin@halagroup.com", "WrongPassword!123");

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(JsonOptions);
        problem.Should().NotBeNull();
        problem!.Detail.Should().Be("البريد الإلكتروني أو كلمة المرور غير صحيحة");
    }

    [Fact]
    public async Task Login_WithNonExistentEmail_ReturnsSame401GenericProblemDetails_NoUserEnumeration()
    {
        // Arrange
        var request = new LoginRequest("doesnotexist@nowhere.com", "SomePassword123!");

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(JsonOptions);
        problem.Should().NotBeNull();
        problem!.Detail.Should().Be("البريد الإلكتروني أو كلمة المرور غير صحيحة");
    }

    [Fact]
    public async Task Refresh_WithoutCsrfHeader_Returns400BadRequest()
    {
        // Arrange
        var req = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        req.Headers.Add("Cookie", "refreshToken=somerawtoken");
        // Missing X-Requested-With header

        // Act
        var response = await _client.SendAsync(req);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(JsonOptions);
        problem!.Title.Should().Be("CSRF Protection");
    }

    [Fact]
    public async Task Refresh_WithValidCookieAndCsrfHeader_RotatesTokenSuccessfully()
    {
        // 1. Login to obtain initial tokens
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("editor@halagroup.com", "Editor@Hala2026!"));
        loginRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var cookieHeader = loginRes.Headers.GetValues("Set-Cookie").First();
        var refreshTokenValue = ExtractCookieValue(cookieHeader, "refreshToken");

        // 2. Perform Refresh
        var refreshReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        refreshReq.Headers.Add("X-Requested-With", "XMLHttpRequest");
        refreshReq.Headers.Add("Cookie", $"refreshToken={refreshTokenValue}");

        var refreshRes = await _client.SendAsync(refreshReq);

        // Assert
        refreshRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var newBody = await refreshRes.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        newBody.Should().NotBeNull();
        newBody!.AccessToken.Should().NotBeNullOrWhiteSpace();

        refreshRes.Headers.Should().ContainKey("Set-Cookie");
        var newCookieHeader = refreshRes.Headers.GetValues("Set-Cookie").First();
        var newRefreshTokenValue = ExtractCookieValue(newCookieHeader, "refreshToken");
        newRefreshTokenValue.Should().NotBe(refreshTokenValue); // Verifies Rotation
    }

    [Fact]
    public async Task Refresh_WhenReused_TriggersReuseDetection_RevokingEntireFamily()
    {
        // 1. Login -> Token T1
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("viewer@halagroup.com", "Viewer@Hala2026!"));
        loginRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var cookie1 = loginRes.Headers.GetValues("Set-Cookie").First();
        var tokenT1 = ExtractCookieValue(cookie1, "refreshToken");

        // 2. Legitimate Refresh -> Token T2 (T1 is now revoked)
        var refreshReq1 = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        refreshReq1.Headers.Add("X-Requested-With", "XMLHttpRequest");
        refreshReq1.Headers.Add("Cookie", $"refreshToken={tokenT1}");
        var refreshRes1 = await _client.SendAsync(refreshReq1);
        refreshRes1.StatusCode.Should().Be(HttpStatusCode.OK);
        var cookie2 = refreshRes1.Headers.GetValues("Set-Cookie").First();
        var tokenT2 = ExtractCookieValue(cookie2, "refreshToken");

        // 3. Attacker uses old revoked token T1 -> triggers Reuse Detection
        var attackerReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        attackerReq.Headers.Add("X-Requested-With", "XMLHttpRequest");
        attackerReq.Headers.Add("Cookie", $"refreshToken={tokenT1}");
        var attackerRes = await _client.SendAsync(attackerReq);
        attackerRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // 4. Victim tries to use current token T2 -> must also be blocked because entire family was revoked!
        var victimReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        victimReq.Headers.Add("X-Requested-With", "XMLHttpRequest");
        victimReq.Headers.Add("Cookie", $"refreshToken={tokenT2}");
        var victimRes = await _client.SendAsync(victimReq);
        victimRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task DeactivatedUser_CannotLogin_Returns401()
    {
        // Arrange
        var request = new LoginRequest("inactive@halagroup.com", "Inactive@Hala2026!");

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task PolicyAuthorization_UnauthenticatedUser_Returns401Unauthorized()
    {
        // Act: try to access protected admin endpoint without token
        var response = await _client.GetAsync("/api/v1/admin/exhibitions");

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task PolicyAuthorization_EditorCannotPublish_Returns403Forbidden()
    {
        // 1. Login as Editor
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("editor@halagroup.com", "Editor@Hala2026!"));
        var authData = await loginRes.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);

        // 2. Try to call Publish endpoint (which requires Exhibitions.Publish policy)
        var publishReq = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/admin/exhibitions/{Guid.NewGuid()}/publish");
        publishReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", authData!.AccessToken);

        var publishRes = await _client.SendAsync(publishReq);

        // Assert
        publishRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task PolicyAuthorization_SuperAdminCanAccessUserManagement_Returns200()
    {
        // 1. Login as SuperAdmin
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
        var authData = await loginRes.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);

        // 2. Call /api/v1/admin/users
        var usersReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/users");
        usersReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", authData!.AccessToken);

        var usersRes = await _client.SendAsync(usersReq);

        // Assert
        usersRes.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task GetUsers_WithRoleFilterAndPagination_FiltersInDatabaseAndReturnsAccurateTotals()
    {
        // 1. Login as SuperAdmin
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
        var authData = await loginRes.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);

        // 2. Filter by role=Viewer with pageSize=1
        var req = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/users?role=Viewer&pageNumber=1&pageSize=1");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", authData!.AccessToken);

        var res = await _client.SendAsync(req);
        res.StatusCode.Should().Be(HttpStatusCode.OK);

        var paged = await res.Content.ReadFromJsonAsync<PagedResult<UserListItemDto>>(JsonOptions);
        paged.Should().NotBeNull();
        paged!.TotalCount.Should().BeGreaterThanOrEqualTo(1);
        paged.PageNumber.Should().Be(1);
        paged.PageSize.Should().Be(1);
        paged.TotalPages.Should().Be(paged.TotalCount);
        paged.Items.Should().HaveCount(1);
        paged.Items.Should().OnlyContain(u => u.Role == "Viewer");

        // 3. Filter by status=active (excludes pending invites and deactivated accounts)
        var activeReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/admin/users?status=active");
        activeReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", authData.AccessToken);
        var activeRes = await _client.SendAsync(activeReq);
        activeRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var activePaged = await activeRes.Content.ReadFromJsonAsync<PagedResult<UserListItemDto>>(JsonOptions);
        activePaged!.Items.Should().OnlyContain(u => u.IsActive && u.InviteAcceptedAtUtc != null);
    }

    [Fact]
    public async Task CreateUser_WithPassword_AllowsImmediateLogin()
    {
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("superadmin@halagroup.com", "SuperAdmin@Hala2026!"));
        var authData = await loginRes.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);

        var email = $"direct_{Guid.NewGuid():N}@halagroup.com";
        var createReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/users/invite");
        createReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", authData!.AccessToken);
        createReq.Content = JsonContent.Create(new InviteUserRequest(email, "Direct User", "Editor", "Direct@2026!"));

        var createRes = await _client.SendAsync(createReq);
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var directLoginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, "Direct@2026!"));
        directLoginRes.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Logout_ClearsSessionAndRevokesToken()
    {
        // 1. Login
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("viewer@halagroup.com", "Viewer@Hala2026!"));
        var cookieHeader = loginRes.Headers.GetValues("Set-Cookie").First();
        var refreshTokenValue = ExtractCookieValue(cookieHeader, "refreshToken");

        // 2. Logout
        var logoutReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/logout");
        logoutReq.Headers.Add("Cookie", $"refreshToken={refreshTokenValue}");
        var logoutRes = await _client.SendAsync(logoutReq);
        logoutRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // 3. Try refreshing with logged out token -> should fail
        var refreshReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        refreshReq.Headers.Add("X-Requested-With", "XMLHttpRequest");
        refreshReq.Headers.Add("Cookie", $"refreshToken={refreshTokenValue}");
        var refreshRes = await _client.SendAsync(refreshReq);
        refreshRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    private static string ExtractCookieValue(string cookieHeader, string cookieName)
    {
        var parts = cookieHeader.Split(';');
        var match = parts.FirstOrDefault(p => p.Trim().StartsWith(cookieName + "="));
        if (match == null) return string.Empty;
        return match.Trim()[(cookieName.Length + 1)..];
    }
}
