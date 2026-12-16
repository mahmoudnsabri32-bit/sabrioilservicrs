using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

public enum CloudState { Disabled, Syncing, Ok, Offline, Error }

/// <summary>إدارة المزامنة مع الموقع: ترفع التغييرات تلقائياً (بعد ثواني من آخر تعديل) وبتعيد المحاولة إذا ما في إنترنت.</summary>
public static class CloudManager
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(90) };
    private static readonly SemaphoreSlim Gate = new(1, 1);
    private static System.Threading.Timer? _debounce;
    private static bool _initialized;

    public static CloudState State { get; private set; } = CloudState.Disabled;
    public static string StatusText { get; private set; } = "المزامنة: غير مفعّلة";
    public static event Action? StatusChanged;

    public static void Init()
    {
        if (_initialized) return;
        _initialized = true;
        AppDb.DataChanged += () => RequestSync();
        using var db = AppDb.Create();
        if (!IsEnabled(db)) SetStatus(CloudState.Disabled, "المزامنة: غير مفعّلة");
    }

    public static string Protect(string plain) =>
        Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(plain), null, DataProtectionScope.CurrentUser));

    private static string? Unprotect(string? stored)
    {
        if (string.IsNullOrEmpty(stored)) return null;
        try { return Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(stored), null, DataProtectionScope.CurrentUser)); }
        catch { return null; }
    }

    public static bool IsEnabled(AppDb db) =>
        SettingsStore.Get(db, CloudConfig.KeyEnabled) == "1"
        && SettingsStore.Get(db, CloudConfig.KeyEmail) != ""
        && SettingsStore.Get(db, CloudConfig.KeyPassword) != "";

    public static string CardBaseUrl(AppDb db)
    {
        var s = SettingsStore.Get(db, CloudConfig.KeyCardBase);
        return string.IsNullOrWhiteSpace(s) ? CloudConfig.DefaultCardBaseUrl : s.Trim();
    }

    private static void SetStatus(CloudState state, string text)
    {
        State = state;
        StatusText = text;
        Application.Current?.Dispatcher.InvokeAsync(() => StatusChanged?.Invoke());
    }

    public static void RequestSync(int delayMs = 3000)
    {
        _debounce?.Dispose();
        _debounce = new System.Threading.Timer(async _ => await SyncNowAsync(), null, delayMs, Timeout.Infinite);
    }

    /// <summary>يختبر بيانات الدخول للموقع. يرجع null عند النجاح أو رسالة الخطأ.</summary>
    public static async Task<string?> TestLoginAsync(string email, string password)
    {
        try
        {
            await new CloudSync(Http).SignInAsync(email, password);
            return null;
        }
        catch (CloudException ex) { return ex.Message; }
        catch (Exception) { return "ما في اتصال بالإنترنت"; }
    }

    /// <summary>يزامن الآن. يرجع (نجاح، رسالة).</summary>
    public static async Task<(bool ok, string message)> SyncNowAsync()
    {
        await Gate.WaitAsync();
        try
        {
            using var db = AppDb.Create();
            db.RaiseChanged = false;
            if (!IsEnabled(db))
            {
                SetStatus(CloudState.Disabled, "المزامنة: غير مفعّلة");
                return (false, "المزامنة غير مفعّلة. فعّلها من الإعدادات.");
            }
            var email = SettingsStore.Get(db, CloudConfig.KeyEmail);
            var password = Unprotect(SettingsStore.Get(db, CloudConfig.KeyPassword));
            if (password == null)
            {
                SetStatus(CloudState.Error, "المزامنة: أعد إدخال كلمة السر");
                return (false, "تعذر قراءة كلمة السر المحفوظة. أعد إدخالها في الإعدادات.");
            }

            SetStatus(CloudState.Syncing, "المزامنة: جاري الرفع...");
            try
            {
                var sync = new CloudSync(Http);
                var token = await sync.SignInAsync(email, password);
                var r = await sync.PushAsync(db, token);
                SettingsStore.Set(db, CloudConfig.KeyLastSync, DateTime.Now.ToString("yyyy-MM-dd HH:mm"));
                SetStatus(CloudState.Ok, $"المزامنة: تمت {DateTime.Now:HH:mm}");
                return (true, $"تمت المزامنة: {r.Customers} عميل، {r.Vehicles} سيارة، {r.Services} صيانة.");
            }
            catch (CloudException ex)
            {
                SetStatus(CloudState.Error, "المزامنة: خطأ");
                return (false, ex.Message);
            }
            catch (Exception)
            {
                SetStatus(CloudState.Offline, "المزامنة: أوفلاين (بتعيد المحاولة)");
                RequestSync(120_000);
                return (false, "ما في اتصال بالإنترنت. رح تتزامن البيانات لما يرجع الاتصال.");
            }
        }
        finally
        {
            Gate.Release();
        }
    }
}
