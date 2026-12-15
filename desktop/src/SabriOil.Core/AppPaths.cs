namespace SabriOil.Core;

public static class AppPaths
{
    public static string DataDir
    {
        get
        {
            var d = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SabriOilServices");
            Directory.CreateDirectory(d);
            return d;
        }
    }

    public static string DbPath => Path.Combine(DataDir, "sabri.db");

    public static string BackupDir
    {
        get
        {
            var d = Path.Combine(DataDir, "Backups");
            Directory.CreateDirectory(d);
            return d;
        }
    }
}
