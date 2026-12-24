using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TeamDock.Application.Features.Comments.CreateComment;
using TeamDock.Application.Features.Comments.DeleteComment;
using TeamDock.Application.Features.Comments.UpdateComment;

namespace TeamDock.Api.Controllers.Comments;

[ApiController]
[Authorize]
[Route("api/comments")]
public class CommentsController : ControllerBase
{
    private readonly ISender _sender;

    public CommentsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPut("{commentId:guid}")]
    [ProducesResponseType(typeof(CommentResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(
        Guid commentId,
        UpdateCommentRequest request,
        CancellationToken cancellationToken)
    {
        var response = await _sender.Send(
            new UpdateCommentCommand(commentId, request.Content, request.MentionedUserIds), cancellationToken);
        return Ok(response);
    }

    [HttpDelete("{commentId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid commentId, CancellationToken cancellationToken)
    {
        await _sender.Send(new DeleteCommentCommand(commentId), cancellationToken);
        return NoContent();
    }
}