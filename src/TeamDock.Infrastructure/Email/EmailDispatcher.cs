using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Domain.Notifications;
using TeamDock.Infrastructure.Persistence;

namespace TeamDock.Infrastructure.Email;

/// Wakes the dispatcher when emails were saved. Without it the dispatcher would have to poll,
/// which keeps a serverless database (Neon) awake around the clock.
public class OutboxSignal
{
    private readonly SemaphoreSlim _semaphore = new(0, 1);

    public void Notify()
    {
        try { _semaphore.Release(); }
        catch (SemaphoreFullException) { /* already signalled */ }
    }

    public Task WaitAsync(TimeSpan timeout, CancellationToken cancellationToken) =>
        _semaphore.WaitAsync(timeout, cancellationToken);
}

/// Delivers the outbox after the request has finished. Failed messages are retried with a growing delay.
public class EmailDispatcher(
    IServiceScopeFactory scopes, OutboxSignal signal, ILogger<EmailDispatcher> logger) : BackgroundService
{
    private const int BatchSize = 20;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            TimeSpan wait;
            try
            {
                wait = await DeliverAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Email dispatch failed");
                wait = TimeSpan.FromMinutes(1);
            }

            try { await signal.WaitAsync(wait, stoppingToken); }
            catch (OperationCanceledException) { return; }
        }
    }

    /// Returns how long to sleep: until the next retry, or until signalled when the outbox is empty.
    private async Task<TimeSpan> DeliverAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var sender = scope.ServiceProvider.GetRequiredService<IEmailSender>();

        if (!sender.IsEnabled)
            return Timeout.InfiniteTimeSpan;

        while (true)
        {
            var now = DateTime.UtcNow;
            var ids = await db.OutgoingEmails.AsNoTracking()
                .Where(e => e.NextAttemptAt <= now)
                .OrderBy(e => e.NextAttemptAt)
                .Take(BatchSize)
                .Select(e => e.Id)
                .ToListAsync(cancellationToken);
            if (ids.Count == 0)
                break;

            foreach (var id in ids)
                await SendOneAsync(db, sender, id, cancellationToken);
        }

        var next = await db.OutgoingEmails.MinAsync(e => (DateTime?)e.NextAttemptAt, cancellationToken);
        if (next is null)
            return Timeout.InfiniteTimeSpan;

        var delay = next.Value - DateTime.UtcNow;
        return delay > TimeSpan.Zero ? delay : TimeSpan.FromSeconds(1);
    }

    private async Task SendOneAsync(
        ApplicationDbContext db, IEmailSender sender, Guid id, CancellationToken cancellationToken)
    {
        // Claimed before sending: a second instance skips it, and a crash here only delays the retry.
        var now = DateTime.UtcNow;
        var claimed = await db.OutgoingEmails
            .Where(e => e.Id == id && e.NextAttemptAt <= now)
            .ExecuteUpdateAsync(s => s
                .SetProperty(e => e.Attempts, e => e.Attempts + 1)
                .SetProperty(e => e.NextAttemptAt, e => now.AddMinutes(1 + e.Attempts * e.Attempts * 5)),
                cancellationToken);
        if (claimed == 0)
            return;

        var email = await db.OutgoingEmails.AsNoTracking().FirstAsync(e => e.Id == id, cancellationToken);
        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(TimeSpan.FromSeconds(30));
            await sender.SendAsync(email.To, email.Subject, email.HtmlBody, email.TextBody, timeout.Token);
        }
        catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
        {
            var givingUp = email.Attempts >= OutgoingEmail.MaxAttempts;
            logger.LogWarning(ex, "Email {EmailId} failed on attempt {Attempt}. Giving up: {GivingUp}",
                id, email.Attempts, givingUp);
            if (!givingUp)
                return;
        }

        await db.OutgoingEmails.Where(e => e.Id == id).ExecuteDeleteAsync(cancellationToken);
    }
}
