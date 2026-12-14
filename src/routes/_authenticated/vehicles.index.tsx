import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Car, Gauge, Plus, Search } from "lucide-react";
import { useServices, useVehicles } from "@/lib/data";
import { buildCustomerRates, computeNext, formatNumber, statusTone, type ServiceStatus } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { VehicleDialog } from "@/components/VehicleDialog";
import { StorageImage } from "@/components/StorageImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/vehicles/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "المركبات | Sabri Oil Services" },
      { name: "description", content: "سجل مركبات العملاء مع حالة تغيير الزيت وتذكيرات الصيانة." },
      { property: "og:title", content: "المركبات | Sabri Oil Services" },
      { property: "og:description", content: "متابعة كل مركبة، عدادها، وموعد تغيير الزيت القادم." },
    ],
  }),
  component: VehiclesPage,
});

function VehiclesPage() {
  const { t } = useI18n();
  const { data: vehicles } = useVehicles();
  const { data: services } = useServices();
  const [q, setQ] = useState("");

  const statusLabel: Record<ServiceStatus, string> = {
    normal: t("normal"),
    soon: t("dueSoon"),
    overdue: t("overdueStatus"),
    unknown: t("noData"),
  };

  const rows = useMemo(
    () => {
      const list = vehicles ?? [];
      const rates = buildCustomerRates(list, services ?? []);
      return list
        .map((v) => {
          const history = (services ?? []).filter((s) => s.vehicle_id === v.id);
          const last = history[0] ?? null;
          return { v, last, next: computeNext(v, last, history, rates.get(v.customer_id) ?? null) };
        })

        .filter(({ v }) =>
          q.trim()
            ? `${v.plate} ${v.brand} ${v.model} ${v.customers?.full_name ?? ""} ${v.customers?.mobile ?? ""}`
                .toLowerCase()
                .includes(q.trim().toLowerCase())
            : true,
        );
    },
    [vehicles, services, q],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{t("vehicles")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length} {t("results")}
          </p>
        </div>
        <VehicleDialog
          trigger={
            <Button className="">
              <Plus className="size-4" />
              {t("addVehicle")}
            </Button>
          }
        />
      </div>

      <div className="relative">
        <Search className="absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground ltr:left-3 rtl:right-3" />
        <Input
          className="ltr:pl-9 rtl:pr-9"
          placeholder={t("searchPlaceholder")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ v, next }, i) => (
          <Link
            key={v.id}
            to="/vehicles/$vehicleId"
            params={{ vehicleId: v.id }}
            className="surface-lux group overflow-hidden rounded-2xl transition-all duration-300 hover:border-primary"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="relative h-36 bg-secondary">
              <StorageImage
                path={v.image_url}
                alt={`${v.brand} ${v.model}`}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                fallback={
                  <div className="flex size-full items-center justify-center">
                    <Car className="size-10 text-muted-foreground/40" />
                  </div>
                }
              />
              <span
                className={cn(
                  "absolute top-3 rounded-full border px-3 py-1 text-xs font-semibold ltr:right-3 rtl:left-3",
                  statusTone[next.status],
                )}
              >
                {statusLabel[next.status]}
              </span>
            </div>
            <div className="p-5">
              <p className="font-display text-lg font-bold">
                {v.brand} {v.model} {v.year ?? ""}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{v.customers?.full_name}</p>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="rounded-lg border border-border bg-secondary px-2.5 py-1 font-mono font-semibold" dir="ltr">
                  {v.plate}
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Gauge className="size-4" />
                  {formatNumber(v.mileage)} {t("km")}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {rows.length === 0 ? <p className="py-16 text-center text-muted-foreground">{t("noData")}</p> : null}
    </div>
  );
}
