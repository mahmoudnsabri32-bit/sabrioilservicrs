using System.Globalization;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core.Models;

namespace SabriOil.Core.Services;

public record ImportResult(int Customers, int Vehicles, int Services, int Skipped);

/// <summary>استيراد بيانات الموقع القديم من ملف JSON (arrays). آمن للتكرار: ما بيكرر اللي انستورد قبل.</summary>
public static class LegacyImporter
{
    private static string? Str(JsonElement e) => e.ValueKind == JsonValueKind.String ? e.GetString() : null;
    private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private static DateTime Date(JsonElement e, DateTime fallback)
    {
        var s = Str(e);
        if (s != null && DateTimeOffset.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.None, out var d))
            return d.LocalDateTime;
        return fallback;
    }

    private static int? Int(JsonElement e)
    {
        if (e.ValueKind == JsonValueKind.Number && e.TryGetInt32(out var n)) return n;
        return null;
    }

    private static double? Dbl(JsonElement e) =>
        e.ValueKind == JsonValueKind.Number && e.TryGetDouble(out var d) ? d : null;

    private static bool Bool(JsonElement e) => e.ValueKind == JsonValueKind.True;

    public static ImportResult Import(AppDb db, string json)
    {
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;
        int nc = 0, nv = 0, ns = 0, skipped = 0;

        var custMap = db.Customers.Where(c => c.LegacyId != null).ToDictionary(c => c.LegacyId!, c => c.Id);
        var vehMap = db.Vehicles.Where(v => v.LegacyId != null).ToDictionary(v => v.LegacyId!, v => v.Id);
        var svcSeen = db.ServiceRecords.Where(s => s.LegacyId != null).Select(s => s.LegacyId!).ToHashSet();

        using var tx = db.Database.BeginTransaction();

        foreach (var r in root.GetProperty("customers").EnumerateArray())
        {
            var legacy = Str(r[0]) ?? "";
            if (legacy == "" || custMap.ContainsKey(legacy)) { skipped++; continue; }
            var c = new Customer
            {
                LegacyId = legacy,
                Name = (Str(r[1]) ?? "").Trim(),
                Phone = PhoneUtil.Clean(Str(r[2])),
                Whatsapp = PhoneUtil.Clean(Str(r[3])),
                Notes = Clean(Str(r[4])),
                CreatedAt = Date(r[5], DateTime.Now),
            };
            if (c.Name.Length == 0) c.Name = "بدون اسم";
            db.Customers.Add(c);
            db.SaveChanges();
            custMap[legacy] = c.Id;
            nc++;
        }

        foreach (var r in root.GetProperty("vehicles").EnumerateArray())
        {
            var legacy = Str(r[0]) ?? "";
            if (legacy == "" || vehMap.ContainsKey(legacy)) { skipped++; continue; }
            if (!custMap.TryGetValue(Str(r[1]) ?? "", out var customerId)) { skipped++; continue; }
            var odo = Int(r[7]);
            var v = new Vehicle
            {
                LegacyId = legacy,
                CustomerId = customerId,
                Make = Clean(Str(r[2])),
                Model = Clean(Str(r[3])),
                Year = Int(r[4]),
                PlateNumber = (Str(r[5]) ?? "").Trim().Trim('`', '\'', '"').Trim(),
                Chassis = Clean(Str(r[6]))?.ToUpperInvariant(),
                CurrentOdometer = odo is > 0 ? odo : null,
                CreatedAt = Date(r[8], DateTime.Now),
            };
            if (v.PlateNumber.Length == 0) v.PlateNumber = "بدون لوحة";
            db.Vehicles.Add(v);
            db.SaveChanges();
            vehMap[legacy] = v.Id;
            nv++;
        }

        foreach (var r in root.GetProperty("services").EnumerateArray())
        {
            var legacy = Str(r[0]) ?? "";
            if (legacy == "" || svcSeen.Contains(legacy)) { skipped++; continue; }
            if (!vehMap.TryGetValue(Str(r[1]) ?? "", out var vehicleId)) { skipped++; continue; }
            var date = Date(r[2], DateTime.Today).Date;
            var odo = Int(r[3]) ?? 0;
            var nextKm = Int(r[13]);
            DateTime? nextDate = Str(r[14]) is { } nd && DateTime.TryParse(nd, CultureInfo.InvariantCulture, DateTimeStyles.None, out var ndv) ? ndv : null;
            var liters = Dbl(r[6]);
            var s = new ServiceRecord
            {
                LegacyId = legacy,
                VehicleId = vehicleId,
                Date = date,
                Odometer = odo,
                OilType = Clean(Str(r[4])),
                Viscosity = Clean(Str(r[5])),
                OilLiters = liters is > 0 ? liters : null,
                OilFilterChanged = Bool(r[7]),
                AirFilterChanged = Bool(r[8]),
                FuelFilterChanged = Bool(r[9]),
                CabinFilterChanged = Bool(r[10]),
                Notes = Clean(Str(r[12])),
                NextServiceKm = nextKm,
                NextServiceDate = nextDate,
                IntervalKm = nextKm.HasValue && nextKm.Value > odo ? nextKm.Value - odo : null,
                IntervalMonths = nextDate.HasValue
                    ? Math.Max(1, (int)Math.Round((nextDate.Value - date).TotalDays / 30.4))
                    : null,
            };
            db.ServiceRecords.Add(s);
            svcSeen.Add(legacy);
            ns++;
        }
        db.SaveChanges();

        // العداد الحالي للسيارة = الأكبر بين عدادها وآخر صيانة
        foreach (var v in db.Vehicles.Include(x => x.ServiceRecords).ToList())
        {
            var max = v.ServiceRecords.Select(s => s.Odometer).DefaultIfEmpty(0).Max();
            if (max > 0 && (v.CurrentOdometer ?? 0) < max) v.CurrentOdometer = max;
        }
        db.SaveChanges();
        tx.Commit();
        return new ImportResult(nc, nv, ns, skipped);
    }
}
