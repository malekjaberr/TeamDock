using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace TeamDock.Tests;

/// The real API on a real PostgreSQL: set ConnectionStrings__Default to an empty throwaway database.
public class ApiFixture : WebApplicationFactory<Program>
{
    public const string Password = "Test-pass-1";
    private static int _address;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("ConnectionStrings__Default")))
            throw new InvalidOperationException("Set ConnectionStrings__Default to a throwaway test database.");

        // Not Development: that would load the developer's own secrets and database.
        builder.UseEnvironment("Testing");
        builder.UseSetting("Database:MigrateOnStartup", "true");
        builder.UseSetting("Jwt:SecretKey", "tests-only-secret-key-at-least-32-characters");
        builder.UseSetting("ForwardedHeaders:TrustAllProxies", "true");
    }

    /// Each client has its own address, so the rate limits of one test never reach another.
    public ApiClient Anonymous()
    {
        var n = Interlocked.Increment(ref _address);
        var http = CreateClient();
        http.DefaultRequestHeaders.Add("X-Forwarded-For", $"10.0.{n / 250}.{n % 250 + 1}");
        return new ApiClient(http);
    }

    public async Task<ApiClient> UserAsync(string name)
    {
        var client = Anonymous();
        client.Email = $"{name}.{Guid.NewGuid():N}@example.test".ToLowerInvariant();
        await client.PostAsync("/auth/register", new { client.Email, Password, DisplayName = name }, 201);
        await client.SignInAsync();
        return client;
    }
}

/// One application for all tests: several would migrate the same empty database at once.
[CollectionDefinition(Name)]
public class ApiCollection : ICollectionFixture<ApiFixture>
{
    public const string Name = "api";
}

public class ApiClient(HttpClient http)
{
    public string Email { get; set; } = string.Empty;
    public Guid UserId { get; private set; }
    public string RefreshToken { get; private set; } = string.Empty;

    public async Task SignInAsync(string password = ApiFixture.Password) =>
        Use(await PostAsync("/auth/login", new { Email, Password = password }));

    /// Continues with the tokens of a sign-in or renewal.
    public void Use(JsonElement session)
    {
        http.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", session.GetProperty("accessToken").GetString());
        RefreshToken = session.GetProperty("refreshToken").GetString()!;
        if (session.TryGetProperty("userId", out var id))
            UserId = id.GetGuid();
    }

    /// False when the session has ended.
    public async Task<bool> TryRenewAsync()
    {
        using var response = await http.SendAsync(Request(HttpMethod.Post, "/auth/refresh", new { RefreshToken }));
        if (response.StatusCode == System.Net.HttpStatusCode.Unauthorized)
            return false;
        response.EnsureSuccessStatusCode();
        Use(await response.Content.ReadFromJsonAsync<JsonElement>());
        return true;
    }

    public Task<JsonElement> GetAsync(string path, int expected = 200) => SendAsync(HttpMethod.Get, path, null, expected);
    public Task<JsonElement> PostAsync(string path, object body, int expected = 200) => SendAsync(HttpMethod.Post, path, body, expected);
    public Task<JsonElement> PutAsync(string path, object body, int expected = 200) => SendAsync(HttpMethod.Put, path, body, expected);
    public Task<JsonElement> PatchAsync(string path, object body, int expected = 200) => SendAsync(HttpMethod.Patch, path, body, expected);
    public Task<JsonElement> DeleteAsync(string path, int expected = 204) => SendAsync(HttpMethod.Delete, path, null, expected);

    public async Task<int> StatusAsync(HttpMethod method, string path, object? body = null)
    {
        using var response = await http.SendAsync(Request(method, path, body));
        return (int)response.StatusCode;
    }

    private async Task<JsonElement> SendAsync(HttpMethod method, string path, object? body, int expected)
    {
        using var response = await http.SendAsync(Request(method, path, body));
        var text = await response.Content.ReadAsStringAsync();
        Assert.True((int)response.StatusCode == expected, $"{method} {path}: {(int)response.StatusCode} {text}");
        return text.Length == 0 ? default : JsonSerializer.Deserialize<JsonElement>(text);
    }

    private static HttpRequestMessage Request(HttpMethod method, string path, object? body) =>
        new(method, "/api" + path) { Content = body is null ? null : JsonContent.Create(body) };
}

public static class Scenario
{
    public static Guid Id(this JsonElement json) => json.GetProperty("id").GetGuid();
    public static string? Text(this JsonElement json, string name) => json.GetProperty(name).GetString();

    public static async Task<Guid> WorkspaceAsync(this ApiClient owner, params ApiClient[] members)
    {
        var id = (await owner.PostAsync("/workspaces", new { Name = "Team" }, 201)).Id();
        foreach (var member in members)
        {
            var invitation = await owner.PostAsync($"/workspaces/{id}/invitations", new { member.Email }, 201);
            await member.PostAsync($"/invitations/{invitation.Id()}/respond", new { Accept = true });
        }
        return id;
    }

    public static async Task<Guid> ProjectAsync(this ApiClient user, Guid workspaceId) =>
        (await user.PostAsync($"/workspaces/{workspaceId}/projects", new { Name = "Project", Status = "Active" }, 201)).Id();

    public static async Task<Guid> TaskAsync(this ApiClient user, Guid projectId, Guid? assignee = null) =>
        (await user.PostAsync($"/projects/{projectId}/tasks",
            new { Title = "Task", Priority = "Medium", AssigneeUserId = assignee, DueDate = DateTime.UtcNow.AddDays(3) }, 201)).Id();
}
