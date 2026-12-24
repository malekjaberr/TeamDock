using System.Security.Cryptography;
using System.Text;

namespace TeamDock.Application.Common.Security;

/// Random 256-bit tokens. A plain SHA-256 is enough to store them: unlike passwords
/// they cannot be guessed, so a slow hash would add nothing.
public static class SecureToken
{
    public static (string Token, string Hash) Create()
    {
        var token = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));
        return (token, Hash(token));
    }

    public static string Hash(string token) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
