using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Booths.Infrastructure.Data;

public class BoothsDbContextFactory : IDesignTimeDbContextFactory<BoothsDbContext>
{
    public BoothsDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
            ?? "Server=localhost\\SQLEXPRESS;Database=BoothsDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True";

        var optionsBuilder = new DbContextOptionsBuilder<BoothsDbContext>();
        optionsBuilder.UseSqlServer(connectionString, b => b.MigrationsAssembly(typeof(BoothsDbContext).Assembly.FullName));

        return new BoothsDbContext(optionsBuilder.Options);
    }
}
