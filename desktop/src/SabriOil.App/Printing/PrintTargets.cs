using System.Printing;

namespace SabriOil.App.Printing;

public static class PrintTargets
{
    public static List<PrintQueue> Queues()
    {
        try
        {
            using var server = new LocalPrintServer();
            return server.GetPrintQueues(new[] { EnumeratedPrintQueueTypes.Local, EnumeratedPrintQueueTypes.Connections })
                .OrderBy(q => q.Name).ToList();
        }
        catch
        {
            return new List<PrintQueue>();
        }
    }

    public static PrintQueue? Default(List<PrintQueue> all)
    {
        try
        {
            using var server = new LocalPrintServer();
            var def = server.DefaultPrintQueue;
            return all.FirstOrDefault(q => q.FullName == def.FullName) ?? all.FirstOrDefault();
        }
        catch
        {
            return all.FirstOrDefault();
        }
    }
}
