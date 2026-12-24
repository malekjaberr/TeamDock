using System.Net;
using TeamDock.Application.Common.Abstractions;
using TeamDock.Domain.Notifications;

namespace TeamDock.Infrastructure.Email;

public class EmailQueue(IApplicationDbContext db, IEmailSender sender) : IEmailQueue
{
    public bool IsEnabled => sender.IsEnabled;

    public void Enqueue(string to, EmailContent content)
    {
        if (!IsEnabled)
            return;

        // Names and titles come from users: encode them in HTML, and keep line breaks out of the subject.
        static string Html(string value) => WebUtility.HtmlEncode(value);
        var subject = string.Join(' ', content.Subject.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries));
        var paragraphs = string.Concat(content.Body.Split('\n')
            .Select(line => $"<p style=\"margin:0 0 14px;color:#4b5563;font-size:15px;line-height:1.6\">{Html(line)}</p>"));

        var html = $"""
            <!doctype html>
            <html><body style="margin:0;padding:32px 16px;background:#f4f5f7;font-family:Segoe UI,Helvetica,Arial,sans-serif">
            <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:32px">
            <p style="margin:0 0 20px;font-weight:700;color:#111827">TeamDock</p>
            <h1 style="margin:0 0 16px;font-size:20px;color:#111827">{Html(content.Heading)}</h1>
            {paragraphs}
            <a href="{Html(content.Link)}" style="display:inline-block;margin-top:8px;padding:11px 20px;background:#111827;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px">{Html(content.ButtonLabel)}</a>
            </div></body></html>
            """;

        db.OutgoingEmails.Add(OutgoingEmail.Create(
            to, subject, html, $"{content.Heading}\n\n{content.Body}\n\n{content.ButtonLabel}: {content.Link}"));
    }
}
