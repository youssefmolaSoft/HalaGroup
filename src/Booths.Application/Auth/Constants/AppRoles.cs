namespace Booths.Application.Auth.Constants;

public static class AppRoles
{
    public const string SuperAdmin = "SuperAdmin";
    public const string Admin = "Admin";
    public const string Editor = "Editor";
    public const string Viewer = "Viewer";

    public static readonly IReadOnlyList<string> AllRoles = new[]
    {
        SuperAdmin,
        Admin,
        Editor,
        Viewer
    };
}
