namespace TeamDock.Application.Features.Identity.Register;

public class RegisterCommandHandler(
    IApplicationDbContext db, IIdentityService identityService, IEmailQueue emailQueue, IAppLinks links)
    : IRequestHandler<RegisterCommand, RegisterResponse>
{
    public async Task<RegisterResponse> Handle(RegisterCommand request, CancellationToken cancellationToken)
    {
        var result = await identityService.RegisterAsync(
            request.Email, request.Password, request.DisplayName, cancellationToken);

        if (!result.Succeeded)
            throw new ConflictException(string.Join(" ", result.Errors));

        var userId = result.UserId!.Value;
        if (emailQueue.IsEnabled)
        {
            await db.QueueEmailConfirmationAsync(
                new UserProfileResult(userId, request.Email, request.DisplayName, false),
                emailQueue, links, cancellationToken);
            await db.SaveChangesAsync(cancellationToken);
        }

        return new RegisterResponse(userId, request.Email, request.DisplayName);
    }
}
