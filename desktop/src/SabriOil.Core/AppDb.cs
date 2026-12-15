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
    }

    public static AppDb Create() => Create(AppPaths.DbPath);

    public static AppDb Create(string path)
    {
        var opts = new DbContextOptionsBuilder<AppDb>().UseSqlite($"Data Source={path}").Options;
        return new AppDb(opts);
    }
}
