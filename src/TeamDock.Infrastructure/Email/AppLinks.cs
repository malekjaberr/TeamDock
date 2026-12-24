using Microsoft.Extensions.Configuration;
using TeamDock.Application.Common.Abstractions;

namespace TeamDock.Infrastructure.Email;

public class AppLinks(IConfiguration configuration) : IAppLinks
{
    // The first allowed origin is the web app in every deployment so far, so App:WebUrl is optional.
    private readonly string _root = (configuration["App:WebUrl"]
        ?? configuration["Cors:AllowedOrigins:0"]
        ?? "http://localhost:5173").TrimEnd('/');

    public string ResetPassword(string token) => $"{_root}/reset-password#token={token}";
    public string ConfirmEmail(string token) => $"{_root}/confirm-email#token={token}";
    public string Invitation(string token) => $"{_root}/app/invitations#token={token}";
    public string Invitations() => $"{_root}/app/invitations";

    public string Project(Guid projectId, Guid? taskId = null) =>
        $"{_root}/app/projects/{projectId}" + (taskId.HasValue ? $"?task={taskId}" : "");
}
