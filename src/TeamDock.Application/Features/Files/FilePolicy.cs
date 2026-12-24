using System.Globalization;
using System.Text;

namespace TeamDock.Application.Features.Files;

/// What may be uploaded. Types that a browser could execute (HTML, SVG, scripts) are left out,
/// and the content type always comes from this list, never from the client.
public static class FilePolicy
{
    public const int MaxFileBytes = 10 * 1024 * 1024;
    public const long MaxWorkspaceBytes = 100L * 1024 * 1024;
    public const int MaxNameLength = 200;

    private static readonly byte[] Zip = [0x50, 0x4B, 0x03, 0x04];

    private static readonly Dictionary<string, (string ContentType, Func<byte[], bool> Matches)> Types =
        new(StringComparer.OrdinalIgnoreCase)
        {
            [".pdf"] = ("application/pdf", b => StartsWith(b, "%PDF"u8)),
            [".png"] = ("image/png", b => StartsWith(b, [0x89, 0x50, 0x4E, 0x47])),
            [".jpg"] = ("image/jpeg", b => StartsWith(b, [0xFF, 0xD8, 0xFF])),
            [".jpeg"] = ("image/jpeg", b => StartsWith(b, [0xFF, 0xD8, 0xFF])),
            [".gif"] = ("image/gif", b => StartsWith(b, "GIF8"u8)),
            [".webp"] = ("image/webp", b => StartsWith(b, "RIFF"u8) && b.Length > 12 && b.AsSpan(8, 4).SequenceEqual("WEBP"u8)),
            [".docx"] = ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", b => StartsWith(b, Zip)),
            [".xlsx"] = ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", b => StartsWith(b, Zip)),
            [".pptx"] = ("application/vnd.openxmlformats-officedocument.presentationml.presentation", b => StartsWith(b, Zip)),
            [".zip"] = ("application/zip", b => StartsWith(b, Zip)),
            [".txt"] = ("text/plain", IsText),
            [".md"] = ("text/plain", IsText),
            [".csv"] = ("text/csv", IsText)
        };

    /// Returns the safe content type, or throws when the extension or the bytes are not acceptable.
    public static string RequireContentType(string fileName, byte[] content)
    {
        if (!Types.TryGetValue(Path.GetExtension(fileName), out var type))
            throw new BadRequestException(
                $"This file type is not allowed. Allowed: {string.Join(", ", Types.Keys.Select(k => k[1..]))}.");
        if (!type.Matches(content))
            throw new BadRequestException("The file content does not match its extension.");
        return type.ContentType;
    }

    /// Drops any path, control characters and the invisible direction marks used to disguise extensions.
    public static string CleanName(string name)
    {
        var lastSeparator = name.LastIndexOfAny(['/', '\\']);
        var builder = new StringBuilder();

        foreach (var c in name[(lastSeparator + 1)..])
        {
            var joiner = c is '\u200C' or '\u200D';
            if (char.IsControl(c) || (!joiner && char.GetUnicodeCategory(c) == UnicodeCategory.Format))
                continue;
            builder.Append("<>:\"|?*".Contains(c) ? '_' : c);
        }

        var clean = builder.ToString().Trim().TrimEnd('.');
        if (clean.Length == 0 || Path.GetFileNameWithoutExtension(clean).Length == 0)
            throw new BadRequestException("The file needs a name.");
        if (clean.Length > MaxNameLength)
            throw new BadRequestException($"The file name can be at most {MaxNameLength} characters.");
        return clean;
    }

    private static bool StartsWith(byte[] content, ReadOnlySpan<byte> signature) => content.AsSpan().StartsWith(signature);

    private static bool IsText(byte[] content) => !content.Contains((byte)0);
}
