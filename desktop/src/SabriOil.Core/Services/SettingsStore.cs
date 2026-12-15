using SabriOil.Core.Models;

namespace SabriOil.Core.Services;

public static class SettingsStore
{
    public const string GarageName = "GarageName";
    public const string GaragePhone = "GaragePhone";
    public const string GarageAddress = "GarageAddress";
    public const string DefaultIntervalKm = "DefaultIntervalKm";
    public const string DefaultIntervalMonths = "DefaultIntervalMonths";

    public static string Get(AppDb db, string key, string fallback = "")
    {
        var s = db.Settings.Find(key);
        return s?.Value ?? fallback;
    }

    public static void Set(AppDb db, string key, string? value)
    {
        var s = db.Settings.Find(key);
        if (s == null) db.Settings.Add(new Setting { Key = key, Value = value });
        else s.Value = value;
        db.SaveChanges();
    }
}
