using Microsoft.AspNetCore.Identity;

namespace Booths.Domain.Entities.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    public ApplicationUser() : base()
    {
        Id = Guid.NewGuid();
        SecurityStamp = Guid.NewGuid().ToString();
    }

    public string FullName { get; set; } = string.Empty;
    public string? JobTitle { get; set; }
    public string? AvatarUrl { get; set; }
    public string? AvatarThumbnailUrl { get; set; }
    public string? PreferredLocale { get; set; }
    public string? PreferredTheme { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? InvitedAtUtc { get; set; }
    public DateTime? InviteAcceptedAtUtc { get; set; }
    public Guid? CreatedByAdminId { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public virtual ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
}
