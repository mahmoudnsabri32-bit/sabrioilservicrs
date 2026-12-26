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
    public async Task Pull_AddsNewWebRecords_WindowsWinsOnExisting()
    {
        var (db, conn) = NewDb();
        using (conn) using (db)
        {
            var (c, v) = Seed(db);
            var h = new FakeHandler();
            var sync = new CloudSync(new HttpClient(h), "https://x.supabase.co", "k");
            await sync.PushAsync(db, "T");
            var cid = db.Customers.Single().LegacyId!;
            var vid = db.Vehicles.Single().LegacyId!;
            var sid = db.ServiceRecords.Single().LegacyId!;

            var newCust = Guid.NewGuid().ToString();
            var newVeh = Guid.NewGuid().ToString();
            var newSvc = Guid.NewGuid().ToString();
            h.Responder = call =>
            {
                string json = call.Url.Contains("/rest/v1/customers") ? JsonSerializer.Serialize(new object[] {
                    new { id = cid, full_name = "EDITED ON WEB", mobile = "0000", whatsapp = "", notes = "", created_at = "2026-01-01T00:00:00+00:00" },
                    new { id = newCust, full_name = "زبون الموقع", mobile = "0568111222", whatsapp = "0568111222", notes = "", created_at = "2026-06-01T10:00:00+00:00" } })
                : call.Url.Contains("/rest/v1/vehicles") ? JsonSerializer.Serialize(new object[] {
                    new { id = vid, customer_id = cid, brand = "WEB", model = "WEB", year = 1999, plate = "123", vin = "", mileage = 1, interval_km = 5000, interval_months = 6, created_at = "2026-01-01T00:00:00+00:00" },
                    new { id = newVeh, customer_id = newCust, brand = "Toyota", model = "Corolla", year = 2018, plate = "777", vin = "", mileage = 90000, interval_km = 7000, interval_months = 6, created_at = "2026-06-01T10:00:00+00:00" } })
                : JsonSerializer.Serialize(new object[] {
                    new { id = sid, vehicle_id = vid, service_date = "2020-01-01", mileage = 1, oil_brand = "WEB", oil_viscosity = "", oil_quantity = 1, oil_filter_changed = false, air_filter_changed = false, cabin_filter_changed = false, fuel_filter_changed = false, notes = "", next_km = 2, next_date = (string?)null, created_at = "2020-01-01T00:00:00+00:00" },
                    new { id = newSvc, vehicle_id = newVeh, service_date = "2026-06-02", mileage = 91000, oil_brand = "Castrol", oil_viscosity = "5W30", oil_quantity = 4.5, oil_filter_changed = true, air_filter_changed = false, cabin_filter_changed = false, fuel_filter_changed = false, notes = "", next_km = 98000, next_date = "2026-12-02", created_at = "2026-06-02T10:00:00+00:00" } });
                return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(json) };
            };

            var r = await sync.PullAsync(db, "T");
            Assert.Equal(new PullResult(1, 1, 1), r);

            // الموجود ما اتغيّر (الغلبة للبرنامج)
            Assert.Equal("أحمد", db.Customers.Single(x => x.LegacyId == cid).Name);
            Assert.Equal("Kia", db.Vehicles.Single(x => x.LegacyId == vid).Make);
            Assert.Equal("Total", db.ServiceRecords.Single(x => x.LegacyId == sid).OilType);

            // الجديد انضاف ومربوط صح
            var nc = db.Customers.Single(x => x.LegacyId == newCust);
            Assert.Equal("زبون الموقع", nc.Name);
            var nv = db.Vehicles.Single(x => x.LegacyId == newVeh);
            Assert.Equal(nc.Id, nv.CustomerId);
            Assert.Equal("Toyota", nv.Make);
            var ns = db.ServiceRecords.Single(x => x.LegacyId == newSvc);
            Assert.Equal(nv.Id, ns.VehicleId);
            Assert.Equal(new DateTime(2026, 6, 2), ns.Date);
            Assert.Equal(7000, ns.IntervalKm);
            Assert.Equal(4.5, ns.OilLiters);
            Assert.Equal(91000, nv.CurrentOdometer);

            // مرة ثانية: ما يضيف شي
            Assert.Equal(new PullResult(0, 0, 0), await sync.PullAsync(db, "T"));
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
