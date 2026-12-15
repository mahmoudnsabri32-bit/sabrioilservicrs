namespace SabriOil.Core.Services;

public static class ReminderMessages
{
    public const string SettingKey = "ReminderTemplate";

    public const string DefaultTemplate =
        "مرحباً {name}، معك كراج صبري لتغيير الزيت. سيارتك {car} (لوحة {plate}) قربت على موعد الصيانة. " +
        "نتشرف بزيارتك لفحص مستوى زيت المحرك وماء المساحات وماء التبريد وقراءة العداد.";

    public static string Build(string template, ReminderItem r) =>
        template.Replace("{name}", r.CustomerName)
            .Replace("{car}", r.CarName)
            .Replace("{plate}", r.Plate)
            .Replace("{date}", r.DueDate?.ToString("yyyy-MM-dd") ?? "")
            .Replace("{km}", r.DueKm?.ToString() ?? "");

    public static string? WhatsappUrl(string? number, string message)
    {
        var n = PhoneUtil.ToWhatsapp(number);
        return n == null ? null : $"https://wa.me/{n}?text={Uri.EscapeDataString(message)}";
    }
}
