using System.Text;

namespace Booths.Application.Common.Helpers;

public static class SearchLikePattern
{
    private const char EscapeCharacter = '\\';
    public const string Escape = "\\";

    public static string Contains(string token)
    {
        var pattern = new StringBuilder(token.Length + 2).Append('%');
        foreach (var character in token)
        {
            if (character is '%' or '_' or '[' or EscapeCharacter) pattern.Append(EscapeCharacter);
            pattern.Append(character);
        }
        return pattern.Append('%').ToString();
    }
}
