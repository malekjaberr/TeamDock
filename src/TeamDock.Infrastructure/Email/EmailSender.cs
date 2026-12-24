using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Net.Mime;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using TeamDock.Application.Common.Abstractions;

namespace TeamDock.Infrastructure.Email;

public class EmailSender(HttpClient http, IOptions<EmailSettings> options, ILogger<EmailSender> logger) : IEmailSender
{
    private readonly EmailSettings _settings = options.Value;

    public bool IsEnabled => _settings.Provider != EmailProvider.None;

    public async Task SendAsync(
        string to, string subject, string htmlBody, string textBody, CancellationToken cancellationToken)
    {
        switch (_settings.Provider)
        {
            case EmailProvider.Log:
                logger.LogInformation("Email to {To}: {Subject}\n{Body}", to, subject, textBody);
                break;

            case EmailProvider.Smtp:
                using (var client = new SmtpClient(_settings.SmtpHost, _settings.SmtpPort))
                using (var message = new MailMessage(
                           new MailAddress(_settings.FromAddress, _settings.FromName), new MailAddress(to)))
                {
                    client.EnableSsl = _settings.SmtpUseTls;
                    if (_settings.SmtpUser != "")
                        client.Credentials = new NetworkCredential(_settings.SmtpUser, _settings.SmtpPassword);

                    message.Subject = subject;
                    message.Body = textBody;
                    message.AlternateViews.Add(
                        AlternateView.CreateAlternateViewFromString(htmlBody, null, MediaTypeNames.Text.Html));
                    await client.SendMailAsync(message, cancellationToken);
                }
                break;

            case EmailProvider.Brevo:
                using (var request = new HttpRequestMessage(HttpMethod.Post, "https://api.brevo.com/v3/smtp/email"))
                {
                    request.Headers.Add("api-key", _settings.ApiKey);
                    request.Content = JsonContent.Create(new
                    {
                        sender = new { name = _settings.FromName, email = _settings.FromAddress },
                        to = new[] { new { email = to } },
                        subject,
                        htmlContent = htmlBody,
                        textContent = textBody
                    });
                    using var response = await http.SendAsync(request, cancellationToken);
                    response.EnsureSuccessStatusCode();
                }
                break;
        }
    }
}
