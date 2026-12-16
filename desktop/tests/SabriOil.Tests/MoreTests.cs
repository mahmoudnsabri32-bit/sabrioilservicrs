using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core;
using SabriOil.Core.Models;
using SabriOil.Core.Services;
using Xunit;

namespace SabriOil.Tests;

public class MoreTests
{
    private static (AppDb db, SqliteConnection conn) NewDb()
    {
        var conn = new SqliteConnection("DataSource=:memory:");
        conn.Open();
        var db = new AppDb(new DbContextOptionsBuilder<AppDb>().UseSqlite(conn).Options);
        db.Initialize();
        return (db, conn);
    }

    [Fact]
    public void Auth_CreateVerifyChange()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            Assert.False(AuthService.HasUsers(db));
            AuthService.CreateUser(db, "Sabri", "1234");
            Assert.True(AuthService.HasUsers(db));
            Assert.NotNull(AuthService.Verify(db, "sabri", "1234"));
            Assert.Null(AuthService.Verify(db, "sabri", "wrong"));
            Assert.Null(AuthService.Verify(db, "nobody", "1234"));
            var u = AuthService.Verify(db, "sabri", "1234")!;
            Assert.Throws<ArgumentException>(() => AuthService.ChangePassword(db, u.Id, "bad", "5678"));
            AuthService.ChangePassword(db, u.Id, "1234", "5678");
            Assert.Null(AuthService.Verify(db, "sabri", "1234"));
            Assert.NotNull(AuthService.Verify(db, "sabri", "5678"));
        }
    }

    [Fact]
    public void Auth_ShortPasswordRejected()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
            Assert.Throws<ArgumentException>(() => AuthService.CreateUser(db, "admin", "12"));
    }

    [Theory]
    [InlineData("0599123456", "970599123456")]
    [InlineData("+972501234567", "972501234567")]
    [InlineData("00962791234567", "962791234567")]
    [InlineData("970599123456", "970599123456")]
    public void WhatsappNumber(string raw, string expected) => Assert.Equal(expected, PhoneUtil.ToWhatsapp(raw));

    [Fact]
    public void QrPng_IsPng()
    {
        var png = QrImage.Png("Sabri Oil Services\nPlate: 123 صبري");
        Assert.Equal(0x89, png[0]);
        Assert.Equal((byte)'P', png[1]);
    }

    [Fact]
    public void Report_SumsRange()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var c = new Customer { Name = "س" };
            Repo.SaveCustomer(db, c);
            var v = new Vehicle { CustomerId = c.Id, PlateNumber = "R1" };
            Repo.SaveVehicle(db, v);
            Repo.AddService(db, new ServiceRecord { VehicleId = v.Id, Date = new DateTime(2026, 3, 5), Odometer = 1000, Price = 100 });
            Repo.AddService(db, new ServiceRecord { VehicleId = v.Id, Date = new DateTime(2026, 3, 20), Odometer = 2000, Price = 50.5 });
            Repo.AddService(db, new ServiceRecord { VehicleId = v.Id, Date = new DateTime(2026, 5, 1), Odometer = 3000, Price = 999 });
            var s = ReportService.Summary(db, new DateTime(2026, 3, 1), new DateTime(2026, 3, 31));
            Assert.Equal(2, s.ServiceCount);
            Assert.Equal(150.5, s.Revenue, 3);
        }
    }

    [Fact]
    public void Service_UpdateAndDelete()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var c = new Customer { Name = "س" };
            Repo.SaveCustomer(db, c);
            var v = new Vehicle { CustomerId = c.Id, PlateNumber = "U1" };
            Repo.SaveVehicle(db, v);
            var s = new ServiceRecord { VehicleId = v.Id, Date = new DateTime(2026, 1, 1), Odometer = 100, IntervalKm = 5000 };
            Repo.AddService(db, s);
            db.Entry(s).State = EntityState.Detached;
            s.IntervalKm = 7000;
            Repo.UpdateService(db, s);
            Assert.Equal(7100, db.ServiceRecords.AsNoTracking().Single().NextServiceKm);
            Repo.DeleteService(db, s.Id);
            Assert.Empty(db.ServiceRecords);
        }
    }
}

public class UpdateTests
{
    private const string Url = "https://github.com/mahmoudnsabri32-bit/sabrioilservicrs/releases/download/v0.4.0/SabriOilServices-Setup.exe";

    private static string Json(string tag, string url) =>
        "{\"tag_name\":\"" + tag + "\",\"body\":\"notes\",\"assets\":[{\"name\":\"SabriOilServices-Setup.exe\",\"browser_download_url\":\"" + url + "\"}]}";

    [Fact]
    public void Newer_Detected()
    {
        var info = UpdateChecker.Parse(Json("v0.4.0", Url), new Version(0, 3, 0, 0));
        Assert.NotNull(info);
        Assert.Equal("v0.4.0", info!.Tag);
    }

    [Fact]
    public void SameOrOlder_Ignored()
    {
        Assert.Null(UpdateChecker.Parse(Json("v0.3.0", Url), new Version(0, 3, 0, 0)));
        Assert.Null(UpdateChecker.Parse(Json("v0.2.0", Url), new Version(0, 3, 0, 0)));
    }

    [Fact]
    public void ForeignUrl_Rejected()
    {
        Assert.Null(UpdateChecker.Parse(Json("v0.9.0", "https://evil.example.com/x.exe"), new Version(0, 3, 0, 0)));
    }
}

public class ImportTests
{
    private const string Json = @"{
 ""customers"":[[""c1"",""أحمد"",""0523358887"",""+9720595878718"","""",""2026-08-08T13:37:25.245471+00:00""],[""c2"",""بدون"","""",""+"","""",""2026-08-09T13:37:25+00:00""]],
 ""vehicles"":[[""v1"",""c1"",""Kia"",""Rio"",2014,""7606398`"","""",1000,""2026-08-08T14:44:28+00:00""]],
 ""services"":[[""s1"",""v1"",""2026-08-08"",5000,""Total"",""5W30"",4,true,true,false,false,""1 | 1"","""",10000,""2027-02-08""]]
}";

    [Fact]
    public void Import_Works_AndIsIdempotent()
    {
        var conn = new SqliteConnection("DataSource=:memory:");
        conn.Open();
        using var db = new AppDb(new DbContextOptionsBuilder<AppDb>().UseSqlite(conn).Options);
        db.Initialize();

        var r1 = LegacyImporter.Import(db, Json);
        Assert.Equal(2, r1.Customers);
        Assert.Equal(1, r1.Vehicles);
        Assert.Equal(1, r1.Services);

        var r2 = LegacyImporter.Import(db, Json);
        Assert.Equal(0, r2.Customers + r2.Vehicles + r2.Services);

        var c = db.Customers.First(x => x.LegacyId == "c1");
        Assert.Equal("0523358887", c.Phone);
        Assert.Equal("+972595878718", c.Whatsapp);
        Assert.Null(db.Customers.First(x => x.LegacyId == "c2").Whatsapp);

        var v = db.Vehicles.Single();
        Assert.Equal("7606398", v.PlateNumber);
        Assert.Equal(5000, v.CurrentOdometer);
        var s = db.ServiceRecords.Single();
        Assert.Equal(5000, s.IntervalKm);
        Assert.Equal(6, s.IntervalMonths);
    }

    [Fact]
    public void Initialize_AddsColumnsToOldDb()
    {
        var path = Path.Combine(Path.GetTempPath(), "old-" + Guid.NewGuid() + ".db");
        using (var db = AppDb.Create(path))
        {
            db.Initialize();
            db.Database.ExecuteSqlRaw("INSERT INTO Customers (Name, CreatedAt) VALUES ('قديم','2026-01-01')");
            // نحاكي قاعدة النسخة القديمة: بدون أعمدة LegacyId
            db.Database.ExecuteSqlRaw("ALTER TABLE Customers DROP COLUMN LegacyId");
            db.Database.ExecuteSqlRaw("ALTER TABLE Vehicles DROP COLUMN LegacyId");
            db.Database.ExecuteSqlRaw("ALTER TABLE ServiceRecords DROP COLUMN LegacyId");
        }
        SqliteConnection.ClearAllPools();
        using (var db = AppDb.Create(path))
        {
            db.Initialize();
            var c = db.Customers.Single();
            Assert.Equal("قديم", c.Name);
            Assert.Null(c.LegacyId);
            Assert.Empty(db.Vehicles.ToList());
            Assert.Empty(db.ServiceRecords.ToList());
        }
        SqliteConnection.ClearAllPools();
        File.Delete(path);
    }

    [Theory]
    [InlineData("0523358887", "972523358887")]
    [InlineData("0599123456", "970599123456")]
    [InlineData("0569123456", "970569123456")]
    public void LocalPrefixes(string raw, string expected) => Assert.Equal(expected, PhoneUtil.ToWhatsapp(raw));

    [Theory]
    [InlineData("+972 0503521118", "+972503521118")]
    [InlineData("+9720595878718", "+970595878718")]
    [InlineData("+ 972598137685", "+972598137685")]
    [InlineData("+", null)]
    [InlineData("059-2274914", "0592274914")]
    public void CleanPhones(string raw, string? expected) => Assert.Equal(expected, PhoneUtil.Clean(raw));
}
