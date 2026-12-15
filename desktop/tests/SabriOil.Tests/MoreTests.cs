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
