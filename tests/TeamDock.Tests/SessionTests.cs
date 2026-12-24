namespace TeamDock.Tests;

[Collection(ApiCollection.Name)]
public class SessionTests(ApiFixture api)
{
    [Fact]
    public async Task Signing_out_ends_the_access_token_at_once()
    {
        var user = await api.UserAsync("User");
        await user.GetAsync("/users/me");
        await user.PostAsync("/auth/logout", new { user.RefreshToken }, 204);

        await user.GetAsync("/users/me", 401);
        await user.PostAsync("/auth/refresh", new { user.RefreshToken }, 401);
    }

    [Fact]
    public async Task A_renewed_session_goes_on()
    {
        var user = await api.UserAsync("User");
        var old = user.RefreshToken;
        user.Use(await user.PostAsync("/auth/refresh", new { user.RefreshToken }));

        Assert.NotEqual(old, user.RefreshToken);
        await user.GetAsync("/users/me");
    }

    [Fact]
    public async Task A_password_change_ends_every_other_session_even_while_it_renews()
    {
        for (var round = 0; round < 5; round++)
        {
            var user = await api.UserAsync("User");
            var change = Task.CompletedTask;
            var start = new TaskCompletionSource();

            // Stolen sessions that renew without a pause until the change is over.
            var thieves = Enumerable.Range(0, 6).Select(async _ =>
            {
                var thief = api.Anonymous();
                thief.Email = user.Email;
                await thief.SignInAsync();
                await start.Task;
                for (var i = 0; i < 50 && !change.IsCompleted; i++)
                {
                    if (await thief.TryRenewAsync() is false)
                        break;
                }
                return thief;
            }).ToList();

            change = ChangePasswordAsync(user, start);
            await change;

            foreach (var thief in await Task.WhenAll(thieves))
                Assert.False(await thief.TryRenewAsync(), "A session survived the password change.");
            await user.GetAsync("/users/me");
        }
    }

    private static async Task ChangePasswordAsync(ApiClient user, TaskCompletionSource start)
    {
        await Task.Delay(1500); // lets the thieves sign in first
        start.SetResult();
        user.Use(await user.PostAsync("/users/me/password",
            new { CurrentPassword = ApiFixture.Password, NewPassword = "Other-pass-2" }));
    }
}
