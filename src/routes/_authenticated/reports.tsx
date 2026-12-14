import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { format, isAfter, startOfMonth, startOfWeek, subDays } from "date-fns";
import { BarChart3, Download, Droplets, Users } from "lucide-react";
import { useCustomers, useServices, useVehicles } from "@/lib/data";
import { formatNumber } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "التقارير | Sabri Oil Services" },
      { name: "description", content: "تقارير يومية وأسبوعية وشهرية لأداء المركز مع تصدير البيانات." },
      { property: "og:title", content: "التقارير | Sabri Oil Services" },
      { property: "og:description", content: "تحليل الخدمات، أكثر الزيوت استخداماً وأنشط العملاء." },
    ],
  }),
  component: ReportsPage,
});

type Period = "daily" | "weekly" | "monthly";

function ReportsPage() {
  const { t } = useI18n();
  const { data: services } = useServices();
  const { data: vehicles } = useVehicles();
  const { data: customers } = useCustomers();
  const [period, setPeriod] = useState<Period>("monthly");

  const from = useMemo(() => {
    const now = new Date();
    if (period === "daily") return subDays(now, 1);
    if (period === "weekly") return startOfWeek(now, { weekStartsOn: 6 });
    return startOfMonth(now);
  }, [period]);

  const rows = (services ?? []).filter((s) => isAfter(new Date(`${s.service_date}T23:59:59`), from));
  const vehiclesById = new Map((vehicles ?? []).map((v) => [v.id, v]));

  const oilCounts = new Map<string, number>();
  const customerCounts = new Map<string, number>();
  for (const s of rows) {
    if (s.oil_brand) oilCounts.set(s.oil_brand, (oilCounts.get(s.oil_brand) ?? 0) + 1);
    const name = vehiclesById.get(s.vehicle_id)?.customers?.full_name;
    if (name) customerCounts.set(name, (customerCounts.get(name) ?? 0) + 1);
  }
  const topOils = [...oilCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const topCustomers = [...customerCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  function exportCsv() {
    const header = ["date", "plate", "brand", "customer", "mileage", "oil", "viscosity", "quantity", "mechanic"];
    const lines = rows.map((s) => {
      const v = vehiclesById.get(s.vehicle_id);
      return [
        s.service_date,
        v?.plate ?? "",
        `${v?.brand ?? ""} ${v?.model ?? ""}`,
        v?.customers?.full_name ?? "",
        s.mileage,
        s.oil_brand ?? "",
        s.oil_viscosity ?? "",
        s.oil_quantity ?? "",
        s.mechanic ?? "",
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(",");
    });
    const blob = new Blob([`\uFEFF${[header.join(","), ...lines].join("\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sabri-report-${period}-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxOil = topOils[0]?.[1] ?? 1;
  const maxCustomer = topCustomers[0]?.[1] ?? 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{t("reports")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{format(from, "yyyy-MM-dd")} → {format(new Date(), "yyyy-MM-dd")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <TabsList>
              <TabsTrigger value="daily">{t("daily")}</TabsTrigger>
              <TabsTrigger value="weekly">{t("weekly")}</TabsTrigger>
              <TabsTrigger value="monthly">{t("monthly")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" onClick={exportCsv}>
            <Download className="size-4" />
            {t("exportExcel")}
          </Button>
          <Button className="" onClick={() => window.print()}>
            {t("exportPdf")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={Droplets} label={t("totalServices")} value={rows.length} />
        <Stat icon={Users} label={t("totalCustomers")} value={customers?.length ?? 0} />
        <Stat icon={BarChart3} label={t("totalVehicles")} value={vehicles?.length ?? 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Ranking title={t("mostUsedOil")} data={topOils} max={maxOil} />
        <Ranking title={t("topCustomers")} data={topCustomers} max={maxCustomer} />
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Droplets; label: string; value: number }) {
  return (
    <div className="surface-lux rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="size-5 text-primary" />
      </div>
      <p className="font-display mt-3 text-4xl font-bold">{formatNumber(value)}</p>
    </div>
  );
}

function Ranking({ title, data, max }: { title: string; data: [string, number][]; max: number }) {
  const { t } = useI18n();
  return (
    <div className="surface-lux rounded-2xl p-6">
      <h2 className="font-display mb-4 text-lg font-semibold">{title}</h2>
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t("noData")}</p>
      ) : (
        <div className="space-y-3">
          {data.map(([name, count]) => (
            <div key={name}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">{name}</span>
                <span className="text-muted-foreground">{formatNumber(count)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className={cn("red-gradient h-full rounded-full transition-all duration-700")}
                  style={{ width: `${Math.max(8, (count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
