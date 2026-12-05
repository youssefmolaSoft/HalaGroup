using Booths.Domain.Entities.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> builder)
    {
        builder.ToTable("RefreshTokens");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.TokenHash)
            .HasMaxLength(128)
            .IsRequired();

        builder.Property(t => t.JwtId)
            .HasMaxLength(128)
            .IsRequired();

        builder.Property(t => t.CreatedByIp)
            .HasMaxLength(64)
            .IsRequired();

        builder.Property(t => t.UserAgent)
            .HasMaxLength(512);

        builder.Property(t => t.RevocationReason)
            .HasMaxLength(256);

        builder.HasIndex(t => t.TokenHash)
            .IsUnique();

        builder.HasIndex(t => t.FamilyId);

        builder.HasIndex(t => t.UserId);

        builder.HasOne(t => t.ReplacedByToken)
            .WithMany()
            .HasForeignKey(t => t.ReplacedByTokenId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
