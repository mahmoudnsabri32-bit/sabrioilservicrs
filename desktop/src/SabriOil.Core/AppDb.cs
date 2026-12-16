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
    public DbSet<PendingDelete> PendingDeletes => Set<PendingDelete>();

    /// <summary>يُطلق بعد أي حفظ يغيّر العملاء أو السيارات أو الصيانات (للمزامنة).</summary>
    public static event Action? DataChanged;

    /// <summary>يوقف إطلاق DataChanged لهذا الاتصال (تستخدمه المزامنة نفسها).</summary>
    public bool RaiseChanged { get; set; } = true;

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        var relevant = RaiseChanged && ChangeTracker.Entries().Any(e =>
            (e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            && (e.Entity is Customer or Vehicle or ServiceRecord or PendingDelete));
        var n = base.SaveChanges(acceptAllChangesOnSuccess);
        if (relevant) DataChanged?.Invoke();
        return n;
    }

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
        Database.ExecuteSqlRaw("CREATE TABLE IF NOT EXISTS \"PendingDeletes\" (\"Id\" INTEGER NOT NULL CONSTRAINT \"PK_PendingDeletes\" PRIMARY KEY AUTOINCREMENT, \"TableName\" TEXT NOT NULL, \"RemoteId\" TEXT NOT NULL)");
        EnsureColumn("Customers", "LegacyId", "TEXT NULL");
        EnsureColumn("Vehicles", "LegacyId", "TEXT NULL");
        EnsureColumn("ServiceRecords", "LegacyId", "TEXT NULL");
    }

    private void EnsureColumn(string table, string column, string typeSql)
    {
        var conn = Database.GetDbConnection();
        var wasClosed = conn.State != System.Data.ConnectionState.Open;
        if (wasClosed) conn.Open();
        try
        {
            var exists = false;
            var tableFound = false;
            using (var cmd = conn.CreateCommand())
            {
                cmd.CommandText = "PRAGMA table_info(\"" + table + "\")";
                using var r = cmd.ExecuteReader();
                while (r.Read())
                {
                    tableFound = true;
                    if (string.Equals(r.GetString(1), column, StringComparison.OrdinalIgnoreCase)) exists = true;
                }
            }
            if (tableFound && !exists)
            {
                using var alter = conn.CreateCommand();
                alter.CommandText = "ALTER TABLE \"" + table + "\" ADD COLUMN \"" + column + "\" " + typeSql;
                alter.ExecuteNonQuery();
            }
        }
        finally
        {
            if (wasClosed) conn.Close();
        }
    }

    public static AppDb Create() => Create(AppPaths.DbPath);

    public static AppDb Create(string path)
    {
        var opts = new DbContextOptionsBuilder<AppDb>().UseSqlite($"Data Source={path}").Options;
        return new AppDb(opts);
    }
}
