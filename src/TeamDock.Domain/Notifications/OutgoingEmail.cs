namespace TeamDock.Domain.Notifications;

/// Outbox row: written in the same transaction as the event, deleted once delivered.
public class OutgoingEmail
{
    public const int MaxAttempts = 5;

    public Guid Id { get; private set; }
    public string To { get; private set; } = string.Empty;
    public string Subject { get; private set; } = string.Empty;
    public string HtmlBody { get; private set; } = string.Empty;
    public string TextBody { get; private set; } = string.Empty;
    public int Attempts { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime NextAttemptAt { get; private set; }

    private OutgoingEmail() { }

    public static OutgoingEmail Create(string to, string subject, string htmlBody, string textBody)
    {
        var now = DateTime.UtcNow;
        return new OutgoingEmail
        {
            Id = Guid.CreateVersion7(),
            To = to,
            Subject = subject.Length > 200 ? subject[..200] : subject,
            HtmlBody = htmlBody,
            TextBody = textBody,
            CreatedAt = now,
            NextAttemptAt = now
        };
    }
}
