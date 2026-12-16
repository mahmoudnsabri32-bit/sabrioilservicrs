using Microsoft.EntityFrameworkCore;
using SabriOil.Core.Models;

namespace SabriOil.Core.Services;

public class DuplicateException : Exception
{
    public DuplicateException(string message) : base(message) { }
}

public static class PhoneUtil
{
    /// <summary>مفتاح مقارنة للرقم: آخر 9 أرقام (يتجاهل 0 و 970 و +).</summary>
    public static string? Key(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return null;
        var digits = new string(phone.Where(char.IsDigit).ToArray());
        if (digits.Length == 0) return null;
        return digits.Length > 9 ? digits[^9..] : digits.TrimStart('0');
    }

    /// <summary>رقم دولي لرابط واتساب. بدون + وبدون 00. الرقم المحلي (يبدأ بـ 0) يعتبر فلسطين 970.</summary>
    public static string? ToWhatsapp(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var digits = new string(raw.Where(char.IsDigit).ToArray());
        if (digits.Length == 0) return null;
        if (raw.TrimStart().StartsWith("+")) return digits;
        if (digits.StartsWith("00")) return digits[2..];
        if (digits.StartsWith("0"))
        {
            // 059 / 056 = شرائح فلسطينية (970)، والباقي (050 052 053 054 055 058) = شرائح 972
            var local = digits[1..];
            return (local.StartsWith("59") || local.StartsWith("56") ? "970" : "972") + local;
        }
        return digits;
    }

    /// <summary>ينظف رقم قديم: يشيل المسافات والشرطات، و"+9720..." يصير "+972...". يرجع null إذا ما في أرقام.</summary>
    public static string? Clean(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var digits = new string(raw.Where(char.IsDigit).ToArray());
        if (digits.Length == 0) return null;
        if (raw.TrimStart().StartsWith("+") || digits.StartsWith("00"))
        {
            if (digits.StartsWith("00")) digits = digits[2..];
            foreach (var cc in new[] { "970", "972" })
                if (digits.StartsWith(cc + "0")) digits = cc + digits[(cc.Length + 1)..];
            return "+" + digits;
        }
        return digits;
    }
}

public static class Repo
{
    public static string NormalizeKey(string? s) =>
        new string((s ?? "").Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();

    public static void SaveCustomer(AppDb db, Customer c)
    {
        c.Name = (c.Name ?? "").Trim();
        if (c.Name.Length == 0) throw new ArgumentException("الاسم مطلوب");
        c.Phone = string.IsNullOrWhiteSpace(c.Phone) ? null : c.Phone.Trim();
        c.Whatsapp = string.IsNullOrWhiteSpace(c.Whatsapp) ? null : c.Whatsapp.Trim();

        var key = PhoneUtil.Key(c.Phone);
        if (key != null)
        {
            var others = db.Customers.AsNoTracking()
                .Where(x => x.Id != c.Id && x.Phone != null)
                .Select(x => new { x.Name, x.Phone }).ToList();
            var dup = others.FirstOrDefault(o => PhoneUtil.Key(o.Phone) == key);
            if (dup != null) throw new DuplicateException($"رقم الهاتف مسجل مسبقاً للعميل: {dup.Name}");
        }

        if (c.Id == 0) db.Customers.Add(c);
        else db.Entry(c).State = EntityState.Modified;
        db.SaveChanges();
    }

    public static void SaveVehicle(AppDb db, Vehicle v)
    {
        v.PlateNumber = (v.PlateNumber ?? "").Trim();
        if (v.PlateNumber.Length == 0) throw new ArgumentException("رقم اللوحة مطلوب");
        if (v.CustomerId == 0) throw new ArgumentException("اختر صاحب السيارة");
        v.Chassis = string.IsNullOrWhiteSpace(v.Chassis) ? null : v.Chassis.Trim().ToUpperInvariant();

        var plateKey = NormalizeKey(v.PlateNumber);
        var others = db.Vehicles.AsNoTracking().Where(x => x.Id != v.Id)
            .Select(x => new { x.PlateNumber, x.Chassis }).ToList();
        if (others.Any(o => NormalizeKey(o.PlateNumber) == plateKey))
            throw new DuplicateException("رقم اللوحة مسجل مسبقاً لسيارة أخرى");
        if (v.Chassis != null && others.Any(o => o.Chassis != null && NormalizeKey(o.Chassis) == NormalizeKey(v.Chassis)))
            throw new DuplicateException("رقم الشاصي مسجل مسبقاً لسيارة أخرى");

        if (v.Id == 0) db.Vehicles.Add(v);
        else db.Entry(v).State = EntityState.Modified;
        db.SaveChanges();
    }

    public static void AddService(AppDb db, ServiceRecord s)
    {
        if (s.VehicleId == 0) throw new ArgumentException("اختر السيارة");
        if (s.Odometer < 0) throw new ArgumentException("قراءة العداد غير صحيحة");
        s.NextServiceKm ??= MaintenanceCalculator.NextKm(s.Odometer, s.IntervalKm);
        s.NextServiceDate ??= MaintenanceCalculator.NextDate(s.Date, s.IntervalMonths);
        db.ServiceRecords.Add(s);
        var v = db.Vehicles.Find(s.VehicleId);
        if (v != null && (v.CurrentOdometer ?? 0) < s.Odometer) v.CurrentOdometer = s.Odometer;
        db.SaveChanges();
    }

    public static void UpdateService(AppDb db, ServiceRecord s)
    {
        if (s.Odometer < 0) throw new ArgumentException("قراءة العداد غير صحيحة");
        s.NextServiceKm = MaintenanceCalculator.NextKm(s.Odometer, s.IntervalKm);
        s.NextServiceDate = MaintenanceCalculator.NextDate(s.Date, s.IntervalMonths);
        db.Entry(s).State = EntityState.Modified;
        var v = db.Vehicles.Find(s.VehicleId);
        if (v != null && (v.CurrentOdometer ?? 0) < s.Odometer) v.CurrentOdometer = s.Odometer;
        db.SaveChanges();
    }

    public static void DeleteService(AppDb db, int id)
    {
        var s = db.ServiceRecords.Find(id);
        if (s == null) return;
        if (s.LegacyId != null) db.PendingDeletes.Add(new PendingDelete { TableName = "services", RemoteId = s.LegacyId });
        db.ServiceRecords.Remove(s);
        db.SaveChanges();
    }

    public static void DeleteCustomer(AppDb db, int id)
    {
        var c = db.Customers.Find(id);
        if (c == null) return;
        if (c.LegacyId != null) db.PendingDeletes.Add(new PendingDelete { TableName = "customers", RemoteId = c.LegacyId });
        db.Customers.Remove(c);
        db.SaveChanges();
    }

    public static void DeleteVehicle(AppDb db, int id)
    {
        var v = db.Vehicles.Find(id);
        if (v == null) return;
        if (v.LegacyId != null) db.PendingDeletes.Add(new PendingDelete { TableName = "vehicles", RemoteId = v.LegacyId });
        db.Vehicles.Remove(v);
        db.SaveChanges();
    }
}
