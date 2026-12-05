using Booths.Domain.Entities.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Booths.Infrastructure.Data.Configurations;

public class SecurityAuditLogConfiguration : IEntityTypeConfiguration<SecurityAuditLog>
{
    public void Configure(EntityTypeBuilder<SecurityAuditLog> builder)
    {
        builder.ToTable("SecurityAuditLogs");

        builder.HasKey(l => l.Id);

        builder.Property(l => l.UserEmail)
            .HasMaxLength(256);

        builder.Property(l => l.IpAddress)
            .HasMaxLength(64)
            .IsRequired();

        builder.Property(l => l.UserAgent)
            .HasMaxLength(512);

        builder.Property(l => l.EventType)
            .HasConversion<string>()
            .HasMaxLength(64);

        builder.Property(l => l.Details)
            .HasMaxLength(2000);

        builder.HasIndex(l => l.TimestampUtc);
        builder.HasIndex(l => l.UserId);
        builder.HasIndex(l => l.EventType);
    }
}
