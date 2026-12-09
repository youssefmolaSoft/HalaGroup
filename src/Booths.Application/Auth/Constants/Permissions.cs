namespace Booths.Application.Auth.Constants;

public static class Permissions
{
    public static class Exhibitions
    {
        public const string Read = "Permissions.Exhibitions.Read";
        public const string Write = "Permissions.Exhibitions.Write";
        public const string Publish = "Permissions.Exhibitions.Publish";
        public const string Delete = "Permissions.Exhibitions.Delete";
    }

    public static class Venues
    {
        public const string Manage = "Permissions.Venues.Manage";
    }

    public static class Sectors
    {
        public const string Manage = "Permissions.Sectors.Manage";
    }

    public static class VisitorServices
    {
        public const string Manage = "Permissions.VisitorServices.Manage";
    }

    public static class Users
    {
        public const string Read = "Permissions.Users.Read";
        public const string Manage = "Permissions.Users.Manage";
    }

    public static class Audit
    {
        public const string Read = "Permissions.Audit.Read";
    }

    public static class SiteContent
    {
        public const string Manage = "Permissions.SiteContent.Manage";
    }

    public static class AboutPage
    {
        public const string Manage = "Permissions.AboutPage.Manage";
    }

    public static class SiteSettings
    {
        public const string Manage = "Permissions.SiteSettings.Manage";
    }

    public static class ServicePages
    {
        public const string Read = "Permissions.ServicePages.Read";
        public const string Write = "Permissions.ServicePages.Write";
    }

    public static class Statistics
    {
        public const string Read = "Permissions.Statistics.Read";
    }

    public static class LegalPages
    {
        public const string Read = "Permissions.LegalPages.Read";
        public const string Write = "Permissions.LegalPages.Write";
        public const string Publish = "Permissions.LegalPages.Publish";
    }

    public static readonly IReadOnlyList<string> All = new[]
    {
        Exhibitions.Read,
        Exhibitions.Write,
        Exhibitions.Publish,
        Exhibitions.Delete,
        Venues.Manage,
        Sectors.Manage,
        VisitorServices.Manage,
        Users.Read,
        Users.Manage,
        Audit.Read,
        SiteContent.Manage,
        AboutPage.Manage,
        SiteSettings.Manage,
        ServicePages.Read,
        ServicePages.Write,
        Statistics.Read,
        LegalPages.Read,
        LegalPages.Write,
        LegalPages.Publish
    };

    public static IReadOnlyList<string> GetPermissionsForRole(string role)
    {
        return role switch
        {
            AppRoles.SuperAdmin => All,
            AppRoles.Admin => new[]
            {
                Exhibitions.Read,
                Exhibitions.Write,
                Exhibitions.Publish,
                Exhibitions.Delete,
                Venues.Manage,
                Sectors.Manage,
                VisitorServices.Manage,
                Users.Read,
                Users.Manage,
                Audit.Read,
                SiteContent.Manage,
                AboutPage.Manage,
                SiteSettings.Manage,
                ServicePages.Read,
                ServicePages.Write,
                Statistics.Read,
                LegalPages.Read,
                LegalPages.Write,
                LegalPages.Publish
            },
            AppRoles.Editor => new[]
            {
                Exhibitions.Read,
                Exhibitions.Write,
                Statistics.Read,
                LegalPages.Read,
                LegalPages.Write
            },
            AppRoles.Viewer => new[]
            {
                Exhibitions.Read,
                Users.Read,
                Statistics.Read,
                LegalPages.Read
            },
            _ => Array.Empty<string>()
        };
    }
}
