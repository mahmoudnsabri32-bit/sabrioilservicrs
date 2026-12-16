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
}
