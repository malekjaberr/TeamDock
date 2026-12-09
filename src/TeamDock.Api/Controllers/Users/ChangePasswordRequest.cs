namespace TeamDock.Api.Controllers.Users;

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);