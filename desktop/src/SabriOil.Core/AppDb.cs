using Microsoft.EntityFrameworkCore;
using SabriOil.Core.Models;

namespace SabriOil.Core;

public class AppDb : DbContext
{
    public AppDb(DbContextOptions<AppDb> options) : base(options) { }

    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<ServiceRecord> ServiceRecords => Set<ServiceRecord>();
    public DbSet<Setting> Settings => Set<Setting>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Customer>().HasIndex(x => x.Name);
        b.Entity<Vehicle>().HasIndex(x => x.PlateNumber);
        b.Entity<Vehicle>().Ignore(x => x.CarName);
        b.Entity<Vehicle>()
            .HasOne(v => v.Customer).WithMany(c => c.Vehicles)
            .HasForeignKey(v => v.CustomerId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<ServiceRecord>()
            .HasOne(s => s.Vehicle).WithMany(v => v.ServiceRecords)
            .HasForeignKey(s => s.VehicleId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<Setting>().HasKey(x => x.Key);
        b.Entity<User>().HasIndex(x => x.Username).IsUnique();
    }

    /// <summary>ينشئ القاعدة أو يضيف الجداول الجديدة لقاعدة قديمة بدون فقدان بيانات.</summary>
    public void Initialize()
    {
        Database.EnsureCreated();
        Database.ExecuteSqlRaw("CREATE TABLE IF NOT EXISTS \"Users\" (\"Id\" INTEGER NOT NULL CONSTRAINT \"PK_Users\" PRIMARY KEY AUTOINCREMENT, \"Username\" TEXT NOT NULL, \"PasswordHash\" TEXT NOT NULL, \"Salt\" TEXT NOT NULL, \"CreatedAt\" TEXT NOT NULL)");
        Database.ExecuteSqlRaw("CREATE UNIQUE INDEX IF NOT EXISTS \"IX_Users_Username\" ON \"Users\" (\"Username\")");
    }

    public static AppDb Create() => Create(AppPaths.DbPath);

    public static AppDb Create(string path)
    {
        var opts = new DbContextOptionsBuilder<AppDb>().UseSqlite($"Data Source={path}").Options;
        return new AppDb(opts);
    }
}
