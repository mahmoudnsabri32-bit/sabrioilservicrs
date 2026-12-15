using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core;
using SabriOil.Core.Models;
using SabriOil.Core.Services;
using Xunit;

namespace SabriOil.Tests;

public class CoreTests
{
    private static (AppDb db, SqliteConnection conn) NewDb()
    {
        var conn = new SqliteConnection("DataSource=:memory:");
        conn.Open();
        var opts = new DbContextOptionsBuilder<AppDb>().UseSqlite(conn).Options;
        var db = new AppDb(opts);
        db.Database.EnsureCreated();
        return (db, conn);
    }

    [Fact]
    public void NextDue_Computed()
    {
        Assert.Equal(15000, MaintenanceCalculator.NextKm(10000, 5000));
        Assert.Null(MaintenanceCalculator.NextKm(10000, null));
        Assert.Equal(new DateTime(2026, 4, 1), MaintenanceCalculator.NextDate(new DateTime(2026, 1, 1), 3));
    }

    [Fact]
    public void Reminder_HalfWayByDate()
    {
        var s = new DateTime(2026, 1, 1);
        var next = new DateTime(2026, 4, 1);
        Assert.Equal(ReminderState.Ok, MaintenanceCalculator.Evaluate(s, 10000, null, next, null, new DateTime(2026, 1, 10)));
        Assert.Equal(ReminderState.HalfWay, MaintenanceCalculator.Evaluate(s, 10000, null, next, null, new DateTime(2026, 2, 20)));
        Assert.Equal(ReminderState.Overdue, MaintenanceCalculator.Evaluate(s, 10000, null, next, null, new DateTime(2026, 4, 1)));
    }

    [Fact]
    public void Reminder_HalfWayByKm()
    {
        var s = new DateTime(2026, 1, 1);
        Assert.Equal(ReminderState.Ok, MaintenanceCalculator.Evaluate(s, 10000, 15000, null, 11000, s));
        Assert.Equal(ReminderState.HalfWay, MaintenanceCalculator.Evaluate(s, 10000, 15000, null, 12600, s));
        Assert.Equal(ReminderState.Overdue, MaintenanceCalculator.Evaluate(s, 10000, 15000, null, 15000, s));
    }

    [Fact]
    public void DuplicatePhone_Rejected_ButOtherFormatsMatch()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            Repo.SaveCustomer(db, new Customer { Name = "أحمد", Phone = "0599123456" });
            var ex = Assert.Throws<DuplicateException>(() =>
                Repo.SaveCustomer(db, new Customer { Name = "آخر", Phone = "+970599123456" }));
            Assert.Contains("أحمد", ex.Message);
        }
    }

    [Fact]
    public void DuplicatePlate_Rejected()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var c = new Customer { Name = "س" };
            Repo.SaveCustomer(db, c);
            Repo.SaveVehicle(db, new Vehicle { CustomerId = c.Id, PlateNumber = "12-345-67" });
            Assert.Throws<DuplicateException>(() =>
                Repo.SaveVehicle(db, new Vehicle { CustomerId = c.Id, PlateNumber = "1234567" }));
        }
    }

    [Fact]
    public void AddService_SetsNextAndOdometer_AndReminderAppears()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var c = new Customer { Name = "س" };
            Repo.SaveCustomer(db, c);
            var v = new Vehicle { CustomerId = c.Id, PlateNumber = "A1", Make = "VW", Model = "Golf", CurrentOdometer = 1000 };
            Repo.SaveVehicle(db, v);
            Repo.AddService(db, new ServiceRecord
            {
                VehicleId = v.Id, Date = new DateTime(2026, 1, 1), Odometer = 10000,
                IntervalKm = 5000, IntervalMonths = 3
            });
            var vv = db.Vehicles.Find(v.Id)!;
            Assert.Equal(10000, vv.CurrentOdometer);
            var rec = db.ServiceRecords.Single();
            Assert.Equal(15000, rec.NextServiceKm);
            Assert.Equal(new DateTime(2026, 4, 1), rec.NextServiceDate);

            Assert.Empty(ReminderService.Get(db, new DateTime(2026, 1, 5)));
            var r = Assert.Single(ReminderService.Get(db, new DateTime(2026, 2, 25)));
            Assert.Equal(ReminderState.HalfWay, r.State);
        }
    }

    [Fact]
    public void Backup_And_Restore_Work()
    {
        var dir = Path.Combine(Path.GetTempPath(), "sabri-test-" + Guid.NewGuid());
        Directory.CreateDirectory(dir);
        var dbPath = Path.Combine(dir, "a.db");
        var bk = Path.Combine(dir, "b.db");
        using (var db = AppDb.Create(dbPath))
        {
            db.Database.EnsureCreated();
            Repo.SaveCustomer(db, new Customer { Name = "نسخة" });
            BackupService.Backup(db, bk);
            Repo.SaveCustomer(db, new Customer { Name = "بعد النسخة" });
        }
        Assert.Null(BackupService.Restore(bk, dbPath));
        using (var db = AppDb.Create(dbPath))
            Assert.Equal(1, db.Customers.Count());
        SqliteConnection.ClearAllPools();
        Directory.Delete(dir, true);
    }

    [Fact]
    public void QrText_ContainsKeyInfo()
    {
        var v = new Vehicle { PlateNumber = "123", Make = "Kia", Model = "Rio", Year = 2018 };
        var s = new ServiceRecord { Date = new DateTime(2026, 1, 1), Odometer = 50000, NextServiceKm = 55000 };
        var t = QrTextBuilder.Build(v, s, "Sabri Oil Services", "0599");
        Assert.Contains("Plate: 123", t);
        Assert.Contains("Next km: 55000", t);
    }
}
