import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Droplets, Plus, Search } from "lucide-react";
import { useServices, useVehicles } from "@/lib/data";
import { formatNumber } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { ServiceDialog } from "@/components/ServiceDialog";
import { DeleteButton } from "@/components/CustomerDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/services")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "سجل الخدمات | Sabri Oil Services" },
      { name: "description", content: "كل عمليات تغيير الزيت والفلاتر والسوائل المسجلة في المركز." },
      { property: "og:title", content: "سجل الخدمات | Sabri Oil Services" },
      { property: "og:description", content: "أرشيف تفصيلي لكل خدمة صيانة نُفذت في المركز." },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const { t } = useI18n();
  const { data: services } = useServices();
  const { data: vehicles } = useVehicles();
  const [q, setQ] = useState("");

  const byId = new Map((vehicles ?? []).map((v) => [v.id, v]));
  const list = (services ?? []).filter((s) => {
    if (!q.trim()) return true;
    const v = byId.get(s.vehicle_id);
    return `${v?.plate ?? ""} ${v?.brand ?? ""} ${v?.customers?.full_name ?? ""} ${s.oil_brand ?? ""} ${s.mechanic ?? ""}`
      .toLowerCase()
      .includes(q.trim().toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{t("services")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length} {t("results")}
          </p>
        </div>
        <ServiceDialog
          trigger={
            <Button className="">
              <Plus className="size-4" />
              {t("addService")}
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

      <div className="surface-lux overflow-hidden rounded-2xl">
        <div className="divide-y divide-border">
          {list.map((s) => {
            const v = byId.get(s.vehicle_id);
            return (
              <div key={s.id} className="flex flex-wrap items-center gap-4 p-4 transition-colors hover:bg-secondary/50">
                <div className="red-gradient flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <Droplets className="size-5 text-primary-foreground" />
                </div>
                <div className="min-w-40 flex-1">
                  {v ? (
                    <Link
                      to="/vehicles/$vehicleId"
                      params={{ vehicleId: v.id }}
                      className="font-semibold hover:text-primary"
                    >
                      {v.plate} · {v.brand} {v.model}
                    </Link>
                  ) : (
                    <span className="font-semibold">—</span>
                  )}
                  <p className="text-xs text-muted-foreground">{v?.customers?.full_name}</p>
                </div>
                <div className="text-sm">
                  <p className="font-medium">{s.service_date}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatNumber(s.mileage)} {t("km")}
                  </p>
                </div>
                <div className="text-sm">
                  <p className="font-medium">{s.oil_brand || "—"}</p>
                  <p className="text-xs text-muted-foreground">{s.oil_viscosity || ""}</p>
                </div>
                <div className="flex gap-1 ltr:ml-auto rtl:mr-auto">
                  <ServiceDialog service={s} trigger={<Button variant="ghost" size="sm">{t("edit")}</Button>} />
                  <DeleteButton table="services" id={s.id} label={t("delete")} />
                </div>
              </div>
            );
          })}
          {list.length === 0 ? <p className="py-16 text-center text-muted-foreground">{t("noData")}</p> : null}
        </div>
      </div>
    </div>
  );
}
