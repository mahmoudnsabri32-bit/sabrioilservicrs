using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace SabriOil.Core.Services;

public static class BackupService
{
    /// <summary>نسخة احتياطية متسقة من القاعدة (VACUUM INTO).</summary>
    public static void Backup(AppDb db, string destPath)
    {
        if (File.Exists(destPath)) File.Delete(destPath);
        var escaped = destPath.Replace("'", "''");
        db.Database.ExecuteSqlRaw("VACUUM INTO '" + escaped + "'");
    }

    /// <summary>نسخة تلقائية مرة باليوم، مع الاحتفاظ بآخر 14 نسخة.</summary>
    public static void AutoBackup(AppDb db, string backupDir)
    {
        Directory.CreateDirectory(backupDir);
        var file = Path.Combine(backupDir, $"auto-{DateTime.Now:yyyy-MM-dd}.db");
        if (!File.Exists(file)) Backup(db, file);
        foreach (var old in Directory.GetFiles(backupDir, "auto-*.db").OrderByDescending(f => f).Skip(14))
            File.Delete(old);
    }

    /// <summary>استعادة نسخة: لازم يكون ما في اتصالات مفتوحة. يرجع رسالة خطأ أو null عند النجاح.</summary>
    public static string? Restore(string backupPath, string dbPath)
    {
        try
        {
            using (var c = new SqliteConnection($"Data Source={backupPath};Mode=ReadOnly"))
            {
                c.Open();
                using var cmd = c.CreateCommand();
                cmd.CommandText = "SELECT COUNT(*) FROM Customers";
                cmd.ExecuteScalar();
            }
            SqliteConnection.ClearAllPools();
            File.Copy(backupPath, dbPath, true);
            foreach (var ext in new[] { "-wal", "-shm" })
                if (File.Exists(dbPath + ext)) File.Delete(dbPath + ext);
            return null;
        }
        catch (Exception ex)
        {
            return "ملف النسخة غير صالح: " + ex.Message;
        }
    }
}
