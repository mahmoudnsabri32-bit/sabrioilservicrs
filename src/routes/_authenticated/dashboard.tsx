import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  AlertTriangle,
  BellRing,
  Stethoscope,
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
import {
  buildCustomerRates,
  computeNext,
  formatNumber,
  statusTone,
  type ServiceStatus,
} from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { BrandLogo } from "@/components/BrandLogo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ServiceDialog } from "@/components/ServiceDialog";
import { VehicleDialog } from "@/components/VehicleDialog";
import { cn } from "@/lib/utils";
import { checkupDate, isCheckupDue } from "@/lib/checkup";

const quickLinks = [
  { to: "/customers", key: "customers", icon: Users },
  { to: "/vehicles", key: "vehicles", icon: Car },
  { to: "/services", key: "services", icon: Droplets },
  { to: "/inventory", key: "inventory", icon: Boxes },
  { to: "/reminders", key: "reminders", icon: BellRing },
  { to: "/checkups", key: "checkups", icon: Stethoscope },
  { to: "/reports", key: "reports", icon: FileBarChart },
  { to: "/settings", key: "settings", icon: SettingsIcon },
] as const;

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "لوحة التحكم | Sabri Oil Services" },
      {
        name: "description",
        content: "إحصائيات المركز: العملاء، المركبات، خدمات اليوم والتذكيرات المستحقة.",
      },
      { property: "og:title", content: "لوحة التحكم | Sabri Oil Services" },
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
    const rates = buildCustomerRates(list, services ?? []);
    return list.map((v) => {
      const history = (services ?? []).filter((s) => s.vehicle_id === v.id);
      const last = history[0] ?? null;
      return {
        vehicle: v,
        last,
        next: computeNext(v, last, history, rates.get(v.customer_id) ?? null),
      };
    });
  }, [vehicles, services]);

  const today = format(new Date(), "yyyy-MM-dd");
  const todayCount = (services ?? []).filter((s) => s.service_date === today).length;
  const overdue = rows.filter((r) => r.next.status === "overdue");
  const soon = rows.filter((r) => r.next.status === "soon");

  const checkupDue = rows.filter(
    (r) =>
      r.last &&
      r.last.checkup_status === "pending" &&
      isCheckupDue(checkupDate(r.last.service_date, r.next.nextDate)),
  ).length;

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
    {
      key: "totalCustomers",
      value: customers?.length ?? 0,
      icon: Users,
      tone: "text-foreground",
      to: "/customers",
    },
    {
      key: "totalVehicles",
      value: vehicles?.length ?? 0,
      icon: Car,
      tone: "text-foreground",
      to: "/vehicles",
    },
    {
      key: "todayServices",
      value: todayCount,
      icon: Droplets,
      tone: "text-primary",
      to: "/services",
    },
    {
      key: "upcoming",
      value: soon.length,
      icon: CalendarClock,
      tone: "text-warning",
      to: "/reminders",
    },
    {
      key: "overdue",
      value: overdue.length,
      icon: AlertTriangle,
      tone: "text-primary",
      to: "/reminders",
    },
  ] as const;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <section className="carbon-panel relative overflow-hidden rounded-3xl p-6 lg:p-8">
        <div className="gear-edge absolute inset-x-0 top-0" aria-hidden />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <BrandLogo className="size-20 lg:size-28" glow={false} />
            <div>
              <h1 className="font-display text-2xl font-black lg:text-4xl">{t("appName")}</h1>
              <p className="mt-1 text-sm text-white/60">{t("tagline")}</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ServiceDialog
              trigger={
                <Button size="lg" className="h-14 px-8 text-base font-bold">
                  <Droplets className="size-5" />
                  تسجيل صيانة
                </Button>
              }
            />
            <VehicleDialog
              trigger={
                <Button size="lg" variant="secondary" className="h-14 px-8 text-base font-bold">
                  <Car className="size-5" />
                  إضافة سيارة
                </Button>
              }
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:hidden">
          {quickLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group hover-lift flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-3.5 py-3"
            >
              <span className="red-gradient flex size-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground transition-transform group-hover:scale-110">
                <item.icon className="size-4" />
              </span>
              <span className="min-w-0 truncate text-sm font-semibold">{t(item.key)}</span>
            </Link>
          ))}
        </div>
      </section>

      {checkupDue > 0 && (
        <Link
          to="/checkups"
          className="flex items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm font-semibold text-primary"
        >
          <Stethoscope className="size-5" />
          حان موعد التواصل مع {checkupDue} زبون للفحص الدوري — اضغط لعرض القائمة
        </Link>
      )}

      <div className="glass-panel rounded-3xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <Search className="size-5 text-primary" />
          <h2 className="font-display text-lg font-semibold">{t("searchVehicle")}</h2>
        </div>
        <Input
          className="h-12 rounded-2xl"
          placeholder={t("searchPlaceholder")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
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

      {/* Bento grid */}
      <div className="grid auto-rows-auto gap-4 lg:grid-cols-6">
        {stats.map((s, i) => (
          <Link
            key={s.key}
            to={s.to}
            className={cn(
              "stat-rise surface-lux hover-lift group relative overflow-hidden rounded-3xl p-5",
              i === 0 ? "lg:col-span-2 lg:row-span-1" : "lg:col-span-1",
              i === 1 ? "lg:col-span-2" : "",
              i === 2 ? "lg:col-span-2" : "",
              i >= 3 ? "lg:col-span-3" : "",
            )}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{t(s.key)}</span>
              <s.icon
                className={cn(
                  "size-5 transition-transform duration-300 group-hover:scale-110",
                  s.tone,
                )}
              />
            </div>
            <p className="font-display mt-3 text-4xl font-extrabold lg:text-5xl">
              {formatNumber(s.value)}
            </p>
          </Link>
        ))}

        <div className="lg:col-span-3">
          <ReminderList title={t("overdue")} rows={overdue} status="overdue" />
        </div>
        <div className="lg:col-span-3">
          <ReminderList title={t("upcoming")} rows={soon} status="soon" />
        </div>
      </div>
    </div>
  );
}

type Row = {
  vehicle: ReturnType<typeof useVehicles>["data"] extends (infer T)[] | undefined ? T : never;
  last: unknown;
  next: ReturnType<typeof computeNext>;
};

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
      <span
        className={cn(
          "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold",
          statusTone[row.next.status],
        )}
      >
        {statusLabel[row.next.status]}
      </span>
    </Link>
  );
}

function ReminderList({
  title,
  rows,
  status,
}: {
  title: string;
  rows: Row[];
  status: ServiceStatus;
}) {
  const { t } = useI18n();
  return (
    <div className="glass-panel h-full rounded-3xl p-5">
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
