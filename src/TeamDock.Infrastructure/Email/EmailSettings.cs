namespace TeamDock.Infrastructure.Email;

public enum EmailProvider
{
    None,

    /// Writes messages, links included, to the application log. For development only.
    Log,
    Smtp,

    /// Brevo's HTTPS API, for hosts that block outgoing SMTP (e.g. Render's free plan).
    Brevo
}

public class EmailSettings
{
    public const string SectionName = "Email";

    public EmailProvider Provider { get; set; } = EmailProvider.None;
    public string FromAddress { get; set; } = string.Empty;
    public string FromName { get; set; } = "TeamDock";

    /// Brevo API key.
    public string ApiKey { get; set; } = string.Empty;

    public string SmtpHost { get; set; } = string.Empty;
    public int SmtpPort { get; set; } = 587;
    public string SmtpUser { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
    public bool SmtpUseTls { get; set; } = true;

    public void Validate()
    {
        var missing = Provider switch
        {
            EmailProvider.Smtp when FromAddress == "" || SmtpHost == "" => "Email:FromAddress and Email:SmtpHost",
            EmailProvider.Brevo when FromAddress == "" || ApiKey == "" => "Email:FromAddress and Email:ApiKey",
            _ => null
        };
        if (missing is not null)
            throw new InvalidOperationException($"Email:Provider is {Provider}, which needs {missing}.");
    }
}
