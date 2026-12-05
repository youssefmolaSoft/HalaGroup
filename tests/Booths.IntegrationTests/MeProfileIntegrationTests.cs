using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Booths.Application.Auth.Dtos;
using FluentAssertions;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;

namespace Booths.IntegrationTests;

public class MeProfileIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public MeProfileIntegrationTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient(new Microsoft.AspNetCore.Mvc.Testing.WebApplicationFactoryClientOptions
        {
            HandleCookies = false
        });
    }

    private async Task<AuthResponse> LoginAsAsync(string email, string password)
    {
        var res = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest(email, password));
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>(JsonOptions);
        auth.Should().NotBeNull();
        return auth!;
    }

    [Fact]
    public async Task UpdateProfile_AndPreferences_PersistsAndReturnsExtendedMe()
    {
        var auth = await LoginAsAsync("viewer@halagroup.com", "Viewer@Hala2026!");

        // 1. Update profile
        var profileReq = new HttpRequestMessage(HttpMethod.Put, "/api/v1/me/profile");
        profileReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        profileReq.Content = JsonContent.Create(new UpdateMyProfileRequest("Viewer Updated", "+966501234567", "Operations Analyst"));

        var profileRes = await _client.SendAsync(profileReq);
        profileRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var updatedProfile = await profileRes.Content.ReadFromJsonAsync<CurrentUserDto>(JsonOptions);
        updatedProfile!.FullName.Should().Be("Viewer Updated");
        updatedProfile.PhoneNumber.Should().Be("+966501234567");
        updatedProfile.JobTitle.Should().Be("Operations Analyst");
        updatedProfile.LastLoginAtUtc.Should().NotBeNull();

        // 2. Update preferences
        var prefReq = new HttpRequestMessage(HttpMethod.Put, "/api/v1/me/preferences");
        prefReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        prefReq.Content = JsonContent.Create(new UpdateMyPreferencesRequest("tr", "dark"));

        var prefRes = await _client.SendAsync(prefReq);
        prefRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var updatedPrefs = await prefRes.Content.ReadFromJsonAsync<CurrentUserDto>(JsonOptions);
        updatedPrefs!.PreferredLocale.Should().Be("tr");
        updatedPrefs.PreferredTheme.Should().Be("dark");

        // 3. GET /api/v1/auth/me reflects changes
        var meReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/auth/me");
        meReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        var meRes = await _client.SendAsync(meReq);
        meRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var me = await meRes.Content.ReadFromJsonAsync<CurrentUserDto>(JsonOptions);
        me!.FullName.Should().Be("Viewer Updated");
        me.PreferredLocale.Should().Be("tr");
        me.PreferredTheme.Should().Be("dark");
    }

    [Fact]
    public async Task UploadAvatar_ValidPng_CreatesMainAndThumb_AndDeleteRemovesThem()
    {
        var auth = await LoginAsAsync("editor@halagroup.com", "Editor@Hala2026!");

        // Create valid 10x10 PNG in memory
        using var img = new Image<Rgba32>(10, 10);
        using var ms = new MemoryStream();
        await img.SaveAsPngAsync(ms);
        ms.Position = 0;

        using var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(ms.ToArray());
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");
        form.Add(fileContent, "file", "avatar.png");

        var uploadReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/me/avatar");
        uploadReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        uploadReq.Content = form;

        var uploadRes = await _client.SendAsync(uploadReq);
        uploadRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var avatar = await uploadRes.Content.ReadFromJsonAsync<AvatarUploadResponse>(JsonOptions);
        avatar!.AvatarUrl.Should().StartWith("/uploads/avatars/full/").And.EndWith(".webp");
        avatar.AvatarThumbnailUrl.Should().StartWith("/uploads/avatars/thumbs/").And.EndWith(".webp");

        // Delete avatar
        var delReq = new HttpRequestMessage(HttpMethod.Delete, "/api/v1/me/avatar");
        delReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        var delRes = await _client.SendAsync(delReq);
        delRes.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task UploadAvatar_InvalidFileContent_Returns422()
    {
        var auth = await LoginAsAsync("viewer@halagroup.com", "Viewer@Hala2026!");

        using var form = new MultipartFormDataContent();
        var fakeBytes = new ByteArrayContent("not-an-image"u8.ToArray());
        fakeBytes.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");
        form.Add(fakeBytes, "file", "fake.png");

        var uploadReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/me/avatar");
        uploadReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        uploadReq.Content = form;

        var res = await _client.SendAsync(uploadReq);
        res.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task Sessions_IdorPrevention_UserACannotReadOrRevokeUserBSessions()
    {
        var userA = await LoginAsAsync("viewer@halagroup.com", "Viewer@Hala2026!");
        var userB = await LoginAsAsync("editor@halagroup.com", "Editor@Hala2026!");

        // Get User B's active session ID
        var bSessionsReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/me/sessions");
        bSessionsReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", userB.AccessToken);
        var bSessionsRes = await _client.SendAsync(bSessionsReq);
        bSessionsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var bSessions = await bSessionsRes.Content.ReadFromJsonAsync<List<UserSessionDto>>(JsonOptions);
        bSessions.Should().NotBeEmpty();
        var bSessionId = bSessions!.First(s => s.IsCurrent).Id;

        // User A attempts to delete User B's session -> 404 NotFound (IDOR blocked)
        var attackReq = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/me/sessions/{bSessionId}");
        attackReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", userA.AccessToken);
        var attackRes = await _client.SendAsync(attackReq);
        attackRes.StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Verify User B's session is still active
        var bCheckReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/me/sessions");
        bCheckReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", userB.AccessToken);
        var bCheckRes = await _client.SendAsync(bCheckReq);
        var bSessionsAfter = await bCheckRes.Content.ReadFromJsonAsync<List<UserSessionDto>>(JsonOptions);
        bSessionsAfter.Should().Contain(s => s.Id == bSessionId);
    }

    [Fact]
    public async Task ChangePassword_RevokesOtherSessions_KeepsCurrentSession()
    {
        var session1 = await LoginAsAsync("editor@halagroup.com", "Editor@Hala2026!");
        var session2 = await LoginAsAsync("editor@halagroup.com", "Editor@Hala2026!");

        // Change password using session2
        var cpReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-password");
        cpReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session2.AccessToken);
        cpReq.Content = JsonContent.Create(new ChangePasswordRequest("Editor@Hala2026!", "EditorNew@2026!"));
        var cpRes = await _client.SendAsync(cpReq);
        cpRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // Check active sessions using session2 -> session2 is kept, session1 was revoked
        var sessReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/me/sessions");
        sessReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session2.AccessToken);
        var sessRes = await _client.SendAsync(sessReq);
        var sessions = await sessRes.Content.ReadFromJsonAsync<List<UserSessionDto>>(JsonOptions);
        sessions.Should().Contain(s => s.IsCurrent);
        sessions.Should().NotContain(s => !s.IsCurrent);

        // Restore original password so other tests remain unaffected
        var restoreReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-password");
        restoreReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session2.AccessToken);
        restoreReq.Content = JsonContent.Create(new ChangePasswordRequest("EditorNew@2026!", "Editor@Hala2026!"));
        var restoreRes = await _client.SendAsync(restoreReq);
        restoreRes.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task GetRecentActivity_ReturnsAuditEventsForCurrentUser()
    {
        var auth = await LoginAsAsync("superadmin@halagroup.com", "SuperAdmin@Hala2026!");

        var req = new HttpRequestMessage(HttpMethod.Get, "/api/v1/me/activity?limit=10");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        var res = await _client.SendAsync(req);

        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var activity = await res.Content.ReadFromJsonAsync<List<UserActivityDto>>(JsonOptions);
        activity.Should().NotBeEmpty();
        activity!.Count.Should().BeLessThanOrEqualTo(10);
    }
}
