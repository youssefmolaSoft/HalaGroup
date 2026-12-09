using System.Net;
using System.Text.RegularExpressions;
using AngleSharp.Dom;
using Booths.Application.LegalPages;
using Booths.Application.LegalPages.Interfaces;
using Ganss.Xss;

namespace Booths.Infrastructure.Services;

public partial class LegalPageHtmlSanitizer : ILegalPageHtmlSanitizer
{
    private readonly HtmlSanitizer _sanitizer;

    [GeneratedRegex(@"^(\s*<(p|br)\s*/?>\s*|&nbsp;)*$", RegexOptions.IgnoreCase)]
    private static partial Regex BlankEditorHtmlRegex();

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex HtmlTagRegex();

    [GeneratedRegex(@"\s+")]
    private static partial Regex MultiWhitespaceRegex();

    public LegalPageHtmlSanitizer()
    {
        _sanitizer = new HtmlSanitizer();
        _sanitizer.AllowedTags.Clear();
        foreach (var tag in LegalPagesConstants.AllowedTags)
        {
            _sanitizer.AllowedTags.Add(tag);
        }

        _sanitizer.AllowedAttributes.Clear();
        _sanitizer.AllowedAttributes.Add("href");
        _sanitizer.AllowedAttributes.Add("target");
        _sanitizer.AllowedAttributes.Add("rel");

        _sanitizer.AllowedSchemes.Clear();
        _sanitizer.AllowedSchemes.Add("https");
        _sanitizer.AllowedSchemes.Add("mailto");
        _sanitizer.AllowedSchemes.Add("tel");

        _sanitizer.AllowedCssProperties.Clear();
        _sanitizer.AllowedClasses.Clear();
        _sanitizer.AllowDataAttributes = false;
        _sanitizer.KeepChildNodes = false;

        _sanitizer.PostProcessNode += (_, args) =>
        {
            if (args.Node is not IElement element ||
                !element.TagName.Equals("A", StringComparison.OrdinalIgnoreCase))
            {
                return;
            }

            var href = element.GetAttribute("href")?.Trim();
            if (string.IsNullOrWhiteSpace(href) || !IsSafeLinkHref(href, out var isExternalHttps))
            {
                element.RemoveAttribute("href");
                element.RemoveAttribute("target");
                element.RemoveAttribute("rel");
                return;
            }

            element.SetAttribute("href", href);
            if (isExternalHttps)
            {
                element.SetAttribute("target", "_blank");
                element.SetAttribute("rel", "noopener noreferrer");
            }
            else
            {
                element.RemoveAttribute("target");
                element.RemoveAttribute("rel");
            }
        };
    }

    public LegalSanitizationResult SanitizeAndInspect(string? rawHtml)
    {
        if (string.IsNullOrWhiteSpace(rawHtml) || BlankEditorHtmlRegex().IsMatch(rawHtml))
        {
            return new LegalSanitizationResult(null, string.Empty, false);
        }

        var sanitized = _sanitizer.Sanitize(rawHtml).Trim();
        var plainText = ExtractPlainText(sanitized);

        if (string.IsNullOrWhiteSpace(plainText))
        {
            // Input was non-blank markup or text, yet sanitization stripped everything meaningful
            return new LegalSanitizationResult(null, string.Empty, true);
        }

        return new LegalSanitizationResult(sanitized, plainText, false);
    }

    public static string ExtractPlainText(string? html)
    {
        if (string.IsNullOrWhiteSpace(html)) return string.Empty;
        var withoutTags = HtmlTagRegex().Replace(html, " ");
        var decoded = WebUtility.HtmlDecode(withoutTags).Replace('\u00A0', ' ');
        return MultiWhitespaceRegex().Replace(decoded, " ").Trim();
    }

    private static bool IsSafeLinkHref(string href, out bool isExternalHttps)
    {
        isExternalHttps = false;
        if (href.Any(char.IsControl)) return false;

        // Disallow protocol-relative or backslash tricks
        if (href.StartsWith("//", StringComparison.Ordinal) || href.StartsWith('\\'))
        {
            return false;
        }

        // Same-site relative paths or fragment anchors
        if (href.StartsWith('/') || href.StartsWith('#'))
        {
            return true;
        }

        if (!Uri.TryCreate(href, UriKind.Absolute, out var uri))
        {
            return false;
        }

        if (uri.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
        {
            isExternalHttps = true;
            return true;
        }

        return uri.Scheme.Equals("mailto", StringComparison.OrdinalIgnoreCase)
            || uri.Scheme.Equals("tel", StringComparison.OrdinalIgnoreCase);
    }
}
