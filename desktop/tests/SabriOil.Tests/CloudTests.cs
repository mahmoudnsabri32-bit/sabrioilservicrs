using System.Net;
using System.Text.Json;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core;
using SabriOil.Core.Models;
using SabriOil.Core.Services;
using Xunit;

namespace SabriOil.Tests;

public class CloudTests
{
    private record Call(HttpMethod Method, string Url, string Body, string? Auth, string? ApiKey);

    private class FakeHandler : HttpMessageHandler
    {
        public List<Call> Calls { get; } = new();
        public Func<Call, HttpResponseMessage> Responder { get; set; } = _ => new HttpResponseMessage(HttpStatusCode.NoContent);

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var body = request.Content == null ? "" : await request.Content.ReadAsStringAsync(ct);
            request.Headers.TryGetValues("apikey", out var keys);
            var call = new Call(request.Method, request.RequestUri!.ToString(), body, request.Headers.Authorization?.ToString(), keys?.FirstOrDefault());
            Calls.Add(call);
            return Responder(call);
        }
    }

    private static (AppDb db, SqliteConnection conn) NewDb()
    {
        var conn = new SqliteConnection("DataSource=:memory:");
        conn.Open();
        var db = new AppDb(new DbContextOptionsBuilder<AppDb>().UseSqlite(conn).Options);
        db.Initialize();
        return (db, conn);
    }

    private static (Customer c, Vehicle v) Seed(AppDb db)
    {
        var c = new Customer { Name = "أحمد", Phone = "0599123456" };
        Repo.SaveCustomer(db, c);
        var v = new Vehicle { CustomerId = c.Id, PlateNumber = "123", Make = "Kia", Model = "Rio", Year = 2014, CurrentOdometer = 1000 };
        Repo.SaveVehicle(db, v);
        Repo.AddService(db, new ServiceRecord { VehicleId = v.Id, Date = new DateTime(2026, 5, 1), Odometer = 5000, OilType = "Total", Viscosity = "5W30", OilLiters = 4, OilFilterChanged = true, IntervalKm = 5000, IntervalMonths = 6 });
        return (c, v);
    }

    [Fact]
    public async Task SignIn_ReturnsToken_AndMapsErrors()
    {
        var h = new FakeHandler { Responder = _ => new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{\"access_token\":\"tok123\"}") } };
        var sync = new CloudSync(new HttpClient(h), "https://x.supabase.co", "sb_publishable_test");
        Assert.Equal("tok123", await sync.SignInAsync("a@b.c", "pw"));
        Assert.Contains("/auth/v1/token?grant_type=password", h.Calls[0].Url);
        Assert.Equal("sb_publishable_test", h.Calls[0].ApiKey);

        h.Responder = _ => new HttpResponseMessage(HttpStatusCode.BadRequest) { Content = new StringContent("{}") };
        var ex = await Assert.ThrowsAsync<CloudException>(() => sync.SignInAsync("a@b.c", "bad"));
        Assert.Contains("غير صحيحة", ex.Message);
    }

    [Fact]
    public async Task Push_UploadsInOrder_WithMappedFields_AndAssignsRemoteIds()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var (c, v) = Seed(db);
            SettingsStore.Set(db, SettingsStore.GaragePhone, "0599000111");
            var h = new FakeHandler();
            var sync = new CloudSync(new HttpClient(h), "https://x.supabase.co", "k");
            var r = await sync.PushAsync(db, "TOKEN");

            Assert.Equal(1, r.Customers);
            Assert.Equal(1, r.Vehicles);
            Assert.Equal(1, r.Services);
            Assert.True(r.GarageUpdated);
            Assert.Equal(new[] { "customers", "vehicles", "services", "garage_settings" },
                h.Calls.Select(x => x.Url.Split("/rest/v1/")[1].Split('?')[0]).ToArray());
            Assert.All(h.Calls, x => Assert.Equal("Bearer TOKEN", x.Auth));

            var cust = db.Customers.Single();
            var veh = db.Vehicles.Single();
            Assert.NotNull(cust.LegacyId);
            Assert.NotNull(veh.LegacyId);

            var vJson = JsonDocument.Parse(h.Calls[1].Body).RootElement[0];
            Assert.Equal(veh.LegacyId, vJson.GetProperty("id").GetString());
            Assert.Equal(cust.LegacyId, vJson.GetProperty("customer_id").GetString());
            Assert.Equal("Kia", vJson.GetProperty("brand").GetString());
            Assert.Equal(5000, vJson.GetProperty("interval_km").GetInt32());

            var sJson = JsonDocument.Parse(h.Calls[2].Body).RootElement[0];
            Assert.Equal(veh.LegacyId, sJson.GetProperty("vehicle_id").GetString());
            Assert.Equal("2026-05-01", sJson.GetProperty("service_date").GetString());
            Assert.Equal(10000, sJson.GetProperty("next_km").GetInt32());
            Assert.Equal(4, sJson.GetProperty("oil_quantity").GetDouble());
            Assert.True(sJson.GetProperty("oil_filter_changed").GetBoolean());
        }
    }

    [Fact]
    public async Task Push_Twice_KeepsSameRemoteIds()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            Seed(db);
            var sync = new CloudSync(new HttpClient(new FakeHandler()), "https://x.supabase.co", "k");
            await sync.PushAsync(db, "T");
            var id1 = db.Vehicles.Single().LegacyId;
            await sync.PushAsync(db, "T");
            Assert.Equal(id1, db.Vehicles.Single().LegacyId);
        }
    }

    [Fact]
    public async Task PendingDeletes_AreSent_AndCleared_OnlyOnSuccess()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var (_, v) = Seed(db);
            var h = new FakeHandler();
            var sync = new CloudSync(new HttpClient(h), "https://x.supabase.co", "k");
            await sync.PushAsync(db, "T");
            var remoteId = db.Vehicles.Single().LegacyId!;

            Repo.DeleteVehicle(db, v.Id);
            Assert.Single(db.PendingDeletes);

            h.Responder = c => c.Method == HttpMethod.Delete ? new HttpResponseMessage(HttpStatusCode.InternalServerError) : new HttpResponseMessage(HttpStatusCode.NoContent);
            await Assert.ThrowsAsync<CloudException>(() => sync.PushAsync(db, "T"));
            Assert.Single(db.PendingDeletes);

            h.Responder = _ => new HttpResponseMessage(HttpStatusCode.NoContent);
            var r = await sync.PushAsync(db, "T");
            Assert.Equal(1, r.Deleted);
            Assert.Empty(db.PendingDeletes);
            Assert.Contains(h.Calls, x => x.Method == HttpMethod.Delete && x.Url.EndsWith("/rest/v1/vehicles?id=eq." + remoteId));
        }
    }

    [Fact]
    public async Task ServerError_Throws_WithTableName()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            Seed(db);
            var h = new FakeHandler { Responder = _ => new HttpResponseMessage(HttpStatusCode.Forbidden) { Content = new StringContent("denied") } };
            var sync = new CloudSync(new HttpClient(h), "https://x.supabase.co", "k");
            var ex = await Assert.ThrowsAsync<CloudException>(() => sync.PushAsync(db, "T"));
            Assert.Contains("customers", ex.Message);
        }
    }

    [Fact]
    public void DataChanged_RaisedOnlyForDataChanges_AndCanBeSuppressed()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var count = 0;
            Action h = () => count++;
            AppDb.DataChanged += h;
            try
            {
                Repo.SaveCustomer(db, new Customer { Name = "س" });
                Assert.True(count >= 1);
                var before = count;
                SettingsStore.Set(db, "X", "1");
                Assert.Equal(before, count);
                db.RaiseChanged = false;
                Repo.SaveCustomer(db, new Customer { Name = "ص" });
                Assert.Equal(before, count);
            }
            finally { AppDb.DataChanged -= h; }
        }
    }

    [Fact]
    public void CardUrl_Built()
    {
        Assert.Equal("https://a.b/v/123", CardLinks.Url("https://a.b/", "123"));
    }
}
