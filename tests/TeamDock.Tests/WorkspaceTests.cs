using Microsoft.Extensions.DependencyInjection;
using TeamDock.Domain.Workspaces;
using TeamDock.Infrastructure.Persistence;

namespace TeamDock.Tests;

[Collection(ApiCollection.Name)]
public class WorkspaceTests(ApiFixture api)
{
    [Fact]
    public async Task Outsiders_get_404_everywhere()
    {
        var owner = await api.UserAsync("Owner");
        var outsider = await api.UserAsync("Outsider");
        var ws = await owner.WorkspaceAsync();
        var project = await owner.ProjectAsync(ws);
        var task = await owner.TaskAsync(project);

        foreach (var path in new[]
                 {
                     $"/workspaces/{ws}", $"/workspaces/{ws}/members", $"/workspaces/{ws}/labels",
                     $"/workspaces/{ws}/invitations", $"/workspaces/{ws}/audit-log", $"/workspaces/{ws}/member-candidates",
                     $"/projects/{project}", $"/projects/{project}/summary", $"/projects/{project}/tasks",
                     $"/projects/{project}/roadmap", $"/projects/{project}/comments", $"/projects/{project}/files",
                     $"/tasks/{task}", $"/tasks/{task}/plan", $"/tasks/{task}/checklist", $"/tasks/{task}/comments",
                 })
            await outsider.GetAsync(path, 404);

        await outsider.PatchAsync($"/tasks/{task}", new { Title = "Mine now" }, 404);
        await outsider.DeleteAsync($"/tasks/{task}", 404);
        Assert.Equal(0, (await outsider.GetAsync("/users/me/dashboard")).GetProperty("workspaces").GetArrayLength());
    }

    [Fact]
    public async Task Members_cannot_do_what_belongs_to_the_owner()
    {
        var owner = await api.UserAsync("Owner");
        var member = await api.UserAsync("Member");
        var ws = await owner.WorkspaceAsync(member);

        await member.GetAsync($"/workspaces/{ws}/audit-log", 403);
        await member.PostAsync($"/workspaces/{ws}/archive", new { }, 403);
        await member.PostAsync($"/workspaces/{ws}/invitations", new { Email = "x@example.test" }, 403);
    }

    [Fact]
    public async Task Parallel_transfers_leave_exactly_one_owner()
    {
        var owner = await api.UserAsync("Owner");
        var a = await api.UserAsync("A");
        var b = await api.UserAsync("B");
        var ws = await owner.WorkspaceAsync(a, b);

        await owner.PostAsync($"/workspaces/{ws}/leave", new { }, 409);
        await Task.WhenAll(new[] { a, b }.Select(u => owner.StatusAsync(
            HttpMethod.Post, $"/workspaces/{ws}/transfer-ownership", new { NewOwnerUserId = u.UserId })));

        var members = await owner.GetAsync($"/workspaces/{ws}/members");
        Assert.Single(members.EnumerateArray(), m => m.Text("role") == "Owner");
        await owner.PostAsync($"/workspaces/{ws}/leave", new { }, 204);
    }

    [Fact]
    public async Task An_archived_workspace_freezes_its_projects()
    {
        var owner = await api.UserAsync("Owner");
        var ws = await owner.WorkspaceAsync();
        var project = await owner.ProjectAsync(ws);
        var change = new { Name = "Renamed", Status = "Active" };
        await owner.PostAsync($"/workspaces/{ws}/archive", new { });

        await owner.PutAsync($"/projects/{project}", change, 409);
        await owner.PostAsync($"/projects/{project}/archive", new { }, 409);

        await owner.PostAsync($"/workspaces/{ws}/unarchive", new { });
        await owner.PutAsync($"/projects/{project}", change);
    }

    [Fact]
    public async Task Withdrawing_invitations_does_not_reset_the_daily_limit()
    {
        var owner = await api.UserAsync("Owner");
        var ws = await owner.WorkspaceAsync();

        // Written directly: 30 requests would hit the per-minute limit first.
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            for (var i = 0; i < 29; i++)
            {
                var sent = WorkspaceInvitation.Create(ws, $"guest{i}@example.test", null, owner.UserId, "hash");
                sent.Revoke();
                db.WorkspaceInvitations.Add(sent);
            }
            await db.SaveChangesAsync();
        }

        await owner.PostAsync($"/workspaces/{ws}/invitations", new { Email = "last@example.test" }, 201);
        await owner.PostAsync($"/workspaces/{ws}/invitations", new { Email = "one-more@example.test" }, 409);
    }
}
