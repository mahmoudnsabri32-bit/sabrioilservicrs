using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core.Models;

namespace SabriOil.Core.Services;

public static class CloudConfig
{
    // مفتاح عام (publishable) مصمم يكون ظاهر، والحماية عن طريق صلاحيات القاعدة وتسجيل الدخول
    public const string SupabaseUrl = "https://whtnnffipsfetsmaockb.supabase.co";
    public const string PublishableKey = "sb_publishable_6xGyLKaogw-vDTjOyp5K5w_ij0qTjGw";
    public const string DefaultCardBaseUrl = "https://sabrioilservicrs.lovable.app";
    public const string KeyEnabled = "CloudEnabled";
    public const string KeyEmail = "CloudEmail";
    public const string KeyPassword = "CloudPasswordProtected";
    public const string KeyLastSync = "CloudLastSync";
    public const string KeyCardBase = "CardBaseUrl";
}

public static class CardLinks
{
    public static string Url(string baseUrl, string remoteId) => baseUrl.TrimEnd('/') + "/v/" + remoteId;
}

public class CloudException : Exception
{
    public CloudException(string message) : base(message) { }
}

public record PullResult(int Customers, int Vehicles, int Services);

public record SyncResult(int Customers, int Vehicles, int Services, int Deleted, bool GarageUpdated);

/// <summary>يرفع بيانات البرنامج المحلية لقاعدة الموقع (Supabase) عشان تشتغل بطاقة الـ QR الإلكترونية.</summary>
public class CloudSync
{
    private readonly HttpClient _http;
    private readonly string _url;
    private readonly string _key;

    public CloudSync(HttpClient http, string? url = null, string? key = null)
    {
        _http = http;
        _url = (url ?? CloudConfig.SupabaseUrl).TrimEnd('/');
        _key = key ?? CloudConfig.PublishableKey;
    }

    public async Task<string> SignInAsync(string email, string password, CancellationToken ct = default)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, _url + "/auth/v1/token?grant_type=password");
        req.Headers.TryAddWithoutValidation("apikey", _key);
        req.Content = new StringContent(JsonSerializer.Serialize(new { email = (email ?? "").Trim(), password }), Encoding.UTF8, "application/json");
        using var resp = await _http.SendAsync(req, ct);
        var body = await resp.Content.ReadAsStringAsync(ct);
        if (!resp.IsSuccessStatusCode)
        {
            var code = (int)resp.StatusCode;
            throw new CloudException(code is 400 or 401 or 422
                ? "البريد أو كلمة السر غير صحيحة"
                : $"تعذر تسجيل الدخول للموقع (رمز {code})");
        }
        using var doc = JsonDocument.Parse(body);
        return doc.RootElement.TryGetProperty("access_token", out var t) && t.GetString() is { Length: > 0 } token
            ? token
            : throw new CloudException("رد غير متوقع من الموقع عند تسجيل الدخول");
    }

    private HttpRequestMessage Build(HttpMethod method, string path, string token)
    {
        var req = new HttpRequestMessage(method, _url + path);
        req.Headers.TryAddWithoutValidation("apikey", _key);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return req;
    }

    private async Task UpsertAsync(string table, List<Dictionary<string, object?>> rows, string token, CancellationToken ct)
    {
        foreach (var chunk in rows.Chunk(200))
        {
            using var req = Build(HttpMethod.Post, $"/rest/v1/{table}?on_conflict=id", token);
            req.Headers.TryAddWithoutValidation("Prefer", "resolution=merge-duplicates,return=minimal");
            req.Content = new StringContent(JsonSerializer.Serialize(chunk), Encoding.UTF8, "application/json");
            using var resp = await _http.SendAsync(req, ct);
            if (!resp.IsSuccessStatusCode)
            {
                var body = await resp.Content.ReadAsStringAsync(ct);
                throw new CloudException($"فشل رفع {table}: {(int)resp.StatusCode} {(body.Length > 200 ? body[..200] : body)}");
            }
        }
    }

    private static string Iso(DateTime d) => new DateTimeOffset(d).ToString("o");

    public async Task<SyncResult> PushAsync(AppDb db, string token, CancellationToken ct = default)
    {
        var prevRaise = db.RaiseChanged;
        db.RaiseChanged = false;
        try
        {
            // رقم موحد لكل سجل (نفس الرقم بالموقع، وبيستخدمه رابط البطاقة)
            var customers = db.Customers.ToList();
            var vehicles = db.Vehicles.Include(v => v.ServiceRecords).ToList();
            var services = db.ServiceRecords.ToList();
            foreach (var c in customers.Where(x => x.LegacyId == null)) c.LegacyId = Guid.NewGuid().ToString();
            foreach (var v in vehicles.Where(x => x.LegacyId == null)) v.LegacyId = Guid.NewGuid().ToString();
            foreach (var s in services.Where(x => x.LegacyId == null)) s.LegacyId = Guid.NewGuid().ToString();
            db.SaveChanges();

            var custRemote = customers.ToDictionary(c => c.Id, c => c.LegacyId!);
            var vehRemote = vehicles.ToDictionary(v => v.Id, v => v.LegacyId!);

            var custRows = customers.Select(c => new Dictionary<string, object?>
            {
                ["id"] = c.LegacyId,
                ["full_name"] = c.Name,
                ["mobile"] = c.Phone ?? "",
                ["whatsapp"] = c.Whatsapp ?? c.Phone ?? "",
                ["notes"] = c.Notes ?? "",
                ["created_at"] = Iso(c.CreatedAt),
            }).ToList();

            var vehRows = vehicles.Where(v => custRemote.ContainsKey(v.CustomerId)).Select(v =>
            {
                var last = v.ServiceRecords.OrderByDescending(s => s.Date).ThenByDescending(s => s.Id).FirstOrDefault();
                return new Dictionary<string, object?>
                {
                    ["id"] = v.LegacyId,
                    ["customer_id"] = custRemote[v.CustomerId],
                    ["brand"] = v.Make ?? "",
                    ["model"] = v.Model ?? "",
                    ["year"] = v.Year,
                    ["plate"] = v.PlateNumber,
                    ["vin"] = v.Chassis ?? "",
                    ["mileage"] = v.CurrentOdometer ?? 0,
                    ["interval_km"] = last?.IntervalKm is > 0 ? last.IntervalKm : 5000,
                    ["interval_months"] = last?.IntervalMonths is > 0 ? last.IntervalMonths : 6,
                    ["created_at"] = Iso(v.CreatedAt),
                };
            }).ToList();

            var svcRows = services.Where(s => vehRemote.ContainsKey(s.VehicleId)).Select(s => new Dictionary<string, object?>
            {
                ["id"] = s.LegacyId,
                ["vehicle_id"] = vehRemote[s.VehicleId],
                ["service_date"] = s.Date.ToString("yyyy-MM-dd"),
                ["mileage"] = s.Odometer,
                ["oil_brand"] = s.OilType ?? "",
                ["oil_viscosity"] = s.Viscosity ?? "",
                ["oil_quantity"] = s.OilLiters ?? 0,
                ["oil_filter_changed"] = s.OilFilterChanged,
                ["air_filter_changed"] = s.AirFilterChanged,
                ["cabin_filter_changed"] = s.CabinFilterChanged,
                ["fuel_filter_changed"] = s.FuelFilterChanged,
                ["notes"] = s.Notes ?? "",
                ["next_km"] = s.NextServiceKm,
                ["next_date"] = s.NextServiceDate?.ToString("yyyy-MM-dd"),
                ["created_at"] = Iso(s.Date),
            }).ToList();

            await UpsertAsync("customers", custRows, token, ct);
            await UpsertAsync("vehicles", vehRows, token, ct);
            await UpsertAsync("services", svcRows, token, ct);

            // بيانات الكراج اللي بتظهر على البطاقة (اللي مش فاضي فقط، بدون تغيير الاسم)
            var garage = new Dictionary<string, object?> { ["id"] = true };
            var phone = SettingsStore.Get(db, SettingsStore.GaragePhone);
            var address = SettingsStore.Get(db, SettingsStore.GarageAddress);
            if (!string.IsNullOrWhiteSpace(phone))
            {
                garage["phone"] = phone.Trim();
                garage["whatsapp"] = PhoneUtil.Clean(phone) ?? phone.Trim();
            }
            if (!string.IsNullOrWhiteSpace(address)) garage["address"] = address.Trim();
            var garageUpdated = false;
            if (garage.Count > 1)
            {
                try { await UpsertAsync("garage_settings", new List<Dictionary<string, object?>> { garage }, token, ct); garageUpdated = true; }
                catch (CloudException) { /* مش أدمن: نتجاهل، البطاقة تضل شغالة */ }
            }

            // عمليات الحذف المعلّقة (حذف العميل بيحذف سياراته وصيانته بالموقع تلقائياً)
            var pending = db.PendingDeletes.OrderBy(p => p.Id).ToList();
            foreach (var p in pending)
            {
                if (p.TableName is not ("customers" or "vehicles" or "services")) { db.PendingDeletes.Remove(p); continue; }
                using var req = Build(HttpMethod.Delete, $"/rest/v1/{p.TableName}?id=eq.{Uri.EscapeDataString(p.RemoteId)}", token);
                using var resp = await _http.SendAsync(req, ct);
                if (!resp.IsSuccessStatusCode) throw new CloudException($"فشل حذف {p.TableName}: {(int)resp.StatusCode}");
                db.PendingDeletes.Remove(p);
                db.SaveChanges();
            }

            return new SyncResult(custRows.Count, vehRows.Count, svcRows.Count, pending.Count, garageUpdated);
        }
        finally
        {
            db.RaiseChanged = prevRaise;
        }
    }

    private async Task<List<JsonElement>> FetchAllAsync(string table, string token, CancellationToken ct)
    {
        var all = new List<JsonElement>();
        const int page = 1000;
        for (var offset = 0; ; offset += page)
        {
            using var req = Build(HttpMethod.Get, $"/rest/v1/{table}?select=*&order=id&limit={page}&offset={offset}", token);
            using var resp = await _http.SendAsync(req, ct);
            var body = await resp.Content.ReadAsStringAsync(ct);
            if (!resp.IsSuccessStatusCode) throw new CloudException($"فشل قراءة {table}: {(int)resp.StatusCode}");
            using var doc = JsonDocument.Parse(body);
            var rows = doc.RootElement.EnumerateArray().Select(e => e.Clone()).ToList();
            all.AddRange(rows);
            if (rows.Count < page) break;
        }
        return all;
    }

    private static string? Str(JsonElement e, string name) =>
        e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    private static int? Int(JsonElement e, string name) =>
        e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetDouble(out var d) ? (int)d : null;

    private static double? Dbl(JsonElement e, string name) =>
        e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetDouble() : null;

    private static bool Bool(JsonElement e, string name) =>
        e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.True;

    private static DateTime? Date(JsonElement e, string name)
    {
        var s = Str(e, name);
        if (s == null) return null;
        return DateTimeOffset.TryParse(s, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var d)
            ? (s.Length <= 10 ? d.DateTime : d.LocalDateTime)
            : null;
    }

    private static string? NullIfEmpty(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    /// <summary>
    /// ينزّل من الموقع السجلات الجديدة اللي مش موجودة بالبرنامج (عملاء/سيارات/صيانات انضافت من الموقع).
    /// الغلبة للبرنامج: السجلات الموجودة عندنا ما بتتعدّل أبداً، وما بنرجّع شي انحذف من البرنامج.
    /// لازم تنستدعى بعد PushAsync.
    /// </summary>
    public async Task<PullResult> PullAsync(AppDb db, string token, CancellationToken ct = default)
    {
        var prevRaise = db.RaiseChanged;
        db.RaiseChanged = false;
        try
        {
            var remoteCustomers = await FetchAllAsync("customers", token, ct);
            var remoteVehicles = await FetchAllAsync("vehicles", token, ct);
            var remoteServices = await FetchAllAsync("services", token, ct);

            var custByRemote = db.Customers.Where(c => c.LegacyId != null).ToDictionary(c => c.LegacyId!, c => c);
            var vehByRemote = db.Vehicles.Where(v => v.LegacyId != null).ToDictionary(v => v.LegacyId!, v => v);
            var svcKnown = db.ServiceRecords.Where(x => x.LegacyId != null).Select(x => x.LegacyId!).ToHashSet();
            var vehRemoteRows = new Dictionary<string, JsonElement>();
            int addedC = 0, addedV = 0, addedS = 0;

            foreach (var r in remoteCustomers)
            {
                var id = Str(r, "id");
                if (id == null || custByRemote.ContainsKey(id)) continue;
                var name = NullIfEmpty(Str(r, "full_name"));
                if (name == null) continue;
                var c = new Customer
                {
                    Name = name,
                    Phone = NullIfEmpty(Str(r, "mobile")),
                    Whatsapp = NullIfEmpty(Str(r, "whatsapp")),
                    Notes = NullIfEmpty(Str(r, "notes")),
                    LegacyId = id,
                    CreatedAt = Date(r, "created_at") ?? DateTime.Now,
                };
                db.Customers.Add(c);
                custByRemote[id] = c;
                addedC++;
            }
            db.SaveChanges();

            foreach (var r in remoteVehicles)
            {
                var id = Str(r, "id");
                if (id == null) continue;
                vehRemoteRows[id] = r;
                if (vehByRemote.ContainsKey(id)) continue;
                var cid = Str(r, "customer_id");
                var plate = NullIfEmpty(Str(r, "plate"));
                if (cid == null || plate == null || !custByRemote.TryGetValue(cid, out var owner)) continue;
                var v = new Vehicle
                {
                    CustomerId = owner.Id,
                    PlateNumber = plate,
                    Chassis = NullIfEmpty(Str(r, "vin")),
                    Make = NullIfEmpty(Str(r, "brand")),
                    Model = NullIfEmpty(Str(r, "model")),
                    Year = Int(r, "year"),
                    CurrentOdometer = Int(r, "mileage"),
                    LegacyId = id,
                    CreatedAt = Date(r, "created_at") ?? DateTime.Now,
                };
                db.Vehicles.Add(v);
                vehByRemote[id] = v;
                addedV++;
            }
            db.SaveChanges();

            foreach (var r in remoteServices)
            {
                var id = Str(r, "id");
                if (id == null || svcKnown.Contains(id)) continue;
                var vid = Str(r, "vehicle_id");
                var date = Date(r, "service_date");
                if (vid == null || date == null || !vehByRemote.TryGetValue(vid, out var car)) continue;
                int? ikm = null, imo = null;
                if (vehRemoteRows.TryGetValue(vid, out var vr)) { ikm = Int(vr, "interval_km"); imo = Int(vr, "interval_months"); }
                var rec = new ServiceRecord
                {
                    VehicleId = car.Id,
                    Date = date.Value,
                    Odometer = Int(r, "mileage") ?? 0,
                    OilType = NullIfEmpty(Str(r, "oil_brand")),
                    Viscosity = NullIfEmpty(Str(r, "oil_viscosity")),
                    OilLiters = Dbl(r, "oil_quantity") is > 0 and var l ? l : null,
                    OilFilterChanged = Bool(r, "oil_filter_changed"),
                    AirFilterChanged = Bool(r, "air_filter_changed"),
                    CabinFilterChanged = Bool(r, "cabin_filter_changed"),
                    FuelFilterChanged = Bool(r, "fuel_filter_changed"),
                    IntervalKm = ikm is > 0 ? ikm : null,
                    IntervalMonths = imo is > 0 ? imo : null,
                    NextServiceKm = Int(r, "next_km"),
                    NextServiceDate = Date(r, "next_date"),
                    Notes = NullIfEmpty(Str(r, "notes")),
                    LegacyId = id,
                };
                db.ServiceRecords.Add(rec);
                svcKnown.Add(id);
                addedS++;
                if (rec.Odometer > (car.CurrentOdometer ?? 0)) car.CurrentOdometer = rec.Odometer;
            }
            db.SaveChanges();

            return new PullResult(addedC, addedV, addedS);
        }
        finally
        {
            db.RaiseChanged = prevRaise;
        }
    }
}
