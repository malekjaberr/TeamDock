namespace TeamDock.Tests;

[Collection(ApiCollection.Name)]
public class TaskTests(ApiFixture api)
{
    [Fact]
    public async Task A_patch_changes_only_the_fields_it_names()
    {
        var owner = await api.UserAsync("Owner");
        var member = await api.UserAsync("Member");
        var task = await owner.TaskAsync(await owner.ProjectAsync(await owner.WorkspaceAsync(member)));

        await member.PatchAsync($"/tasks/{task}", new { Title = "Better title", Description = "Why" });
        var moved = await owner.PatchAsync($"/tasks/{task}", new { Status = "InProgress" });

        Assert.Equal("Better title", moved.Text("title"));
        Assert.Equal("Why", moved.Text("description"));
        Assert.NotNull(moved.Text("dueDate"));

        var cleared = await owner.PatchAsync($"/tasks/{task}", new { Description = "", ClearDueDate = true });
        Assert.Null(cleared.Text("description"));
        Assert.Null(cleared.Text("dueDate"));
        Assert.Equal("InProgress", cleared.Text("status"));

        await owner.PatchAsync($"/tasks/{task}", new { Title = " " }, 400);
    }

    [Fact]
    public async Task Put_still_replaces_the_whole_task()
    {
        var owner = await api.UserAsync("Owner");
        var task = await owner.TaskAsync(await owner.ProjectAsync(await owner.WorkspaceAsync()));
        await owner.PatchAsync($"/tasks/{task}", new { Description = "Old" });

        var replaced = await owner.PutAsync($"/tasks/{task}", new { Title = "New", Status = "Todo", Priority = "Low" });

        Assert.Null(replaced.Text("description"));
        Assert.Null(replaced.Text("dueDate"));
    }

    [Fact]
    public async Task A_done_task_never_has_open_steps()
    {
        var owner = await api.UserAsync("Owner");
        var project = await owner.ProjectAsync(await owner.WorkspaceAsync());

        for (var i = 0; i < 10; i++)
        {
            var task = await owner.TaskAsync(project);
            await Task.WhenAll(
                owner.StatusAsync(HttpMethod.Patch, $"/tasks/{task}", new { Status = "Done" }),
                owner.StatusAsync(HttpMethod.Post, $"/tasks/{task}/plan/steps", new { Title = "Late step" }));

            var after = await owner.GetAsync($"/tasks/{task}");
            Assert.False(after.Text("status") == "Done" && after.GetProperty("planTotal").GetInt32() > 0);
        }
    }

    [Fact]
    public async Task Leaving_unassigns_the_tasks_and_is_logged_by_name()
    {
        var owner = await api.UserAsync("Owner");
        var member = await api.UserAsync("Member");
        var ws = await owner.WorkspaceAsync(member);
        var project = await owner.ProjectAsync(ws);
        var first = await owner.TaskAsync(project, member.UserId);
        await owner.TaskAsync(project, member.UserId);

        await member.PostAsync($"/workspaces/{ws}/leave", new { }, 204);

        Assert.Null((await owner.GetAsync($"/tasks/{first}")).Text("assigneeUserId"));
        var log = await owner.GetAsync($"/workspaces/{ws}/audit-log?entityType=Task&pageSize=50");
        Assert.Equal(2, log.GetProperty("items").EnumerateArray().Count(e =>
            e.Text("action") == "Updated"
            && e.GetProperty("changes").EnumerateArray().Any(c => c.Text("oldValue") == "Member" && c.Text("newValue") is null)));
    }
}
