using System.Text.Json;

namespace SabriOil.Core.Services;

public record UpdateInfo(string Tag, string DownloadUrl, string Notes);

public static class UpdateChecker
{
    public const string Repo = "mahmoudnsabri32-bit/sabrioilservicrs";
    public const string AssetName = "SabriOilServices-Setup.exe";
    private const string AllowedPrefix = "https://github.com/" + Repo + "/releases/download/";

    public static bool IsNewer(string tag, Version current)
    {
        var t = (tag ?? "").Trim().TrimStart('v', 'V');
        return Version.TryParse(t, out var v) && v > current;
    }

    public static UpdateInfo? Parse(string json, Version current)
    {
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;
        if (!root.TryGetProperty("tag_name", out var tagEl)) return null;
        var tag = tagEl.GetString() ?? "";
        if (!IsNewer(tag, current)) return null;
        if (!root.TryGetProperty("assets", out var assets)) return null;
        foreach (var a in assets.EnumerateArray())
        {
            if (a.TryGetProperty("name", out var n) && n.GetString() == AssetName
                && a.TryGetProperty("browser_download_url", out var u))
            {
                var url = u.GetString() ?? "";
                if (!url.StartsWith(AllowedPrefix, StringComparison.Ordinal)) return null;
                var notes = root.TryGetProperty("body", out var b) ? b.GetString() ?? "" : "";
                return new UpdateInfo(tag, url, notes);
            }
        }
        return null;
    }

    public static async Task<UpdateInfo?> CheckAsync(HttpClient http, Version current, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Get, $"https://api.github.com/repos/{Repo}/releases/latest");
        req.Headers.UserAgent.ParseAdd("SabriOilServices");
        req.Headers.Accept.ParseAdd("application/vnd.github+json");
        using var resp = await http.SendAsync(req, ct);
        if (resp.StatusCode == System.Net.HttpStatusCode.NotFound) return null;
        resp.EnsureSuccessStatusCode();
        return Parse(await resp.Content.ReadAsStringAsync(ct), current);
    }
}
