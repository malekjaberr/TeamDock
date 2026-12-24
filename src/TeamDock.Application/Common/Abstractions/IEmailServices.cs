namespace TeamDock.Application.Common.Abstractions;

/// Delivers one message now. Application code uses <see cref="IEmailQueue"/> instead.
public interface IEmailSender
{
    bool IsEnabled { get; }

    Task SendAsync(string to, string subject, string htmlBody, string textBody, CancellationToken cancellationToken);
}

public record EmailContent(string Subject, string Heading, string Body, string ButtonLabel, string Link);

/// Adds the message to the outbox; it is sent only if the current unit of work is saved.
public interface IEmailQueue
{
    bool IsEnabled { get; }

    void Enqueue(string to, EmailContent content);
}

/// Absolute links into the web app. Tokens go in the fragment, which browsers never send to a server.
public interface IAppLinks
{
    string ResetPassword(string token);
    string ConfirmEmail(string token);
    string Invitation(string token);
    string Project(Guid projectId, Guid? taskId = null);
    string Invitations();
}
