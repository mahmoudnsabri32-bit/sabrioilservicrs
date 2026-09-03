import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  AlertTriangle,
  BellRing,
  Boxes,
  Car,
  CalendarClock,
  Droplets,
  FileBarChart,
  Search,
  Settings as SettingsIcon,
  Users,
} from "lucide-react";
import { useCustomers, useServices, useVehicles } from "@/lib/data";
import { computeNext, formatNumber, statusTone, type ServiceStatus } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const quickLinks = [
  { to: "/customers", key: "customers", icon: Users },
  { to: "/vehicles", key: "vehicles", icon: Car },
  { to: "/services", key: "services", icon: Droplets },
  { to: "/inventory", key: "inventory", icon: Boxes },
  { to: "/reminders", key: "reminders", icon: BellRing },
  { to: "/reports", key: "reports", icon: FileBarChart },
  { to: "/settings", key: "settings", icon: SettingsIcon },
] as const;

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "لوحة التحكم | صبري لخدمة الزيوت" },
      { name: "description", content: "إحصائيات المركز: العملاء، المركبات، خدمات اليوم والتذكيرات المستحقة." },
      { property: "og:title", content: "لوحة التحكم | صبري لخدمة الزيوت" },
      { property: "og:description", content: "متابعة فورية لتغييرات الزيت المستحقة والمتأخرة." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { t } = useI18n();
  const { data: customers } = useCustomers();
  const { data: vehicles } = useVehicles();
  const { data: services } = useServices();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const list = vehicles ?? [];
    return list.map((v) => {
      const history = (services ?? []).filter((s) => s.vehicle_id === v.id);
      const last = history[0] ?? null;
      return { vehicle: v, last, next: computeNext(v, last, history) };
    });
  }, [vehicles, services]);


  const today = format(new Date(), "yyyy-MM-dd");
  const todayCount = (services ?? []).filter((s) => s.service_date === today).length;
  const overdue = rows.filter((r) => r.next.status === "overdue");
  const soon = rows.filter((r) => r.next.status === "soon");

  const filtered = q.trim()
    ? rows.filter((r) => {
        const needle = q.trim().toLowerCase();
        return [
          r.vehicle.plate,
          r.vehicle.brand,
          r.vehicle.model,
          r.vehicle.customers?.full_name,
          r.vehicle.customers?.mobile,
          r.vehicle.id,
        ]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(needle));
      })
    : [];

  const stats = [
    { key: "totalCustomers", value: customers?.length ?? 0, icon: Users, tone: "text-foreground", to: "/customers" },
    { key: "totalVehicles", value: vehicles?.length ?? 0, icon: Car, tone: "text-foreground", to: "/vehicles" },
    { key: "todayServices", value: todayCount, icon: Droplets, tone: "text-primary", to: "/services" },
    { key: "upcoming", value: soon.length, icon: CalendarClock, tone: "text-warning", to: "/reminders" },
    { key: "overdue", value: overdue.length, icon: AlertTriangle, tone: "text-primary", to: "/reminders" },
  ] as const;

  return (
    <div className="mx-auto max-w-[1600px] space-y-8">
      <div className="surface-lux relative overflow-hidden rounded-3xl p-6 lg:p-8">
        <div className="red-gradient pointer-events-none absolute -top-24 opacity-20 blur-3xl ltr:-right-16 rtl:-left-16 size-64 rounded-full" />
        <h1 className="font-display text-3xl font-bold lg:text-4xl">{t("dashboard")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("tagline")}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {quickLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[var(--shadow-red)]"
            >
              <span className="red-gradient flex size-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground transition-transform group-hover:scale-110">
                <item.icon className="size-4" />
              </span>
              <span className="min-w-0 truncate text-sm font-semibold">{t(item.key)}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((s, i) => (
          <Link
            key={s.key}
            to={s.to}
            className="stat-rise speed-line surface-lux group rounded-2xl p-5 transition-transform duration-300 hover:-translate-y-1"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{t(s.key)}</span>
              <s.icon className={cn("size-5 transition-transform duration-300 group-hover:scale-110", s.tone)} />
            </div>
            <p className="font-display mt-3 text-4xl font-bold">{formatNumber(s.value)}</p>
          </Link>
        ))}
      </div>

      <div className="surface-lux rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <Search className="size-5 text-primary" />
          <h2 className="font-display text-lg font-semibold">{t("searchVehicle")}</h2>
        </div>
        <Input placeholder={t("searchPlaceholder")} value={q} onChange={(e) => setQ(e.target.value)} />
        {q.trim() ? (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-muted-foreground">
              {filtered.length} {t("results")}
            </p>
            {filtered.slice(0, 8).map((r) => (
              <VehicleRow key={r.vehicle.id} row={r} />
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ReminderList title={t("overdue")} rows={overdue} status="overdue" />
        <ReminderList title={t("upcoming")} rows={soon} status="soon" />
      </div>
    </div>
  );
}

type Row = { vehicle: ReturnType<typeof useVehicles>["data"] extends (infer T)[] | undefined ? T : never; last: unknown; next: ReturnType<typeof computeNext> };

function VehicleRow({ row }: { row: Row }) {
  const { t } = useI18n();
  const statusLabel: Record<ServiceStatus, string> = {
    normal: t("normal"),
    soon: t("dueSoon"),
    overdue: t("overdueStatus"),
    unknown: t("noData"),
  };
  return (
    <Link
      to="/vehicles/$vehicleId"
      params={{ vehicleId: row.vehicle.id }}
      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-all hover:border-primary/40 hover:shadow-[var(--shadow-red)]"
    >
      <div className="min-w-0">
        <p className="truncate font-semibold">
          {row.vehicle.plate} · {row.vehicle.brand} {row.vehicle.model}
        </p>
        <p className="truncate text-xs text-muted-foreground">{row.vehicle.customers?.full_name}</p>
      </div>
      <span className={cn("shrink-0 rounded-full border px-3 py-1 text-xs font-semibold", statusTone[row.next.status])}>
        {statusLabel[row.next.status]}
      </span>
    </Link>
  );
}

function ReminderList({ title, rows, status }: { title: string; rows: Row[]; status: ServiceStatus }) {
  const { t } = useI18n();
  return (
    <div className="surface-lux rounded-2xl p-5">
      <div className="mb-4 flex items-center gap-2">
        <span
          className={cn(
            "size-2.5 rounded-full",
            status === "overdue" ? "bg-primary" : status === "soon" ? "bg-warning" : "bg-success",
          )}
        />
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <span className="text-sm text-muted-foreground">({rows.length})</span>
      </div>
      <div className="space-y-2">
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("noData")}</p>
        ) : (
          rows.slice(0, 6).map((r) => <VehicleRow key={r.vehicle.id} row={r} />)
        )}
      </div>
    </div>
  );
}
