import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { format } from "date-fns";
import { ArrowLeft, Car, Gauge, Phone, Plus, Printer, QrCode as QrIcon } from "lucide-react";
import { useServices, useSettings, useVehicle } from "@/lib/data";
import { computeNext, formatNumber, statusTone, type ServiceStatus } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { ServiceDialog } from "@/components/ServiceDialog";
import { VehicleDialog } from "@/components/VehicleDialog";
import { DeleteButton } from "@/components/CustomerDialog";
import { StorageImage } from "@/components/StorageImage";
import { QrCode } from "@/components/QrCode";
import logoAsset from "@/assets/sabri-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/vehicles/$vehicleId")({
  head: () => ({
    meta: [
      { title: "ملف المركبة | صبري لخدمة الزيوت" },
      { name: "description", content: "تفاصيل المركبة، سجل تغيير الزيت، رمز QR وبطاقة الخدمة القابلة للطباعة." },
      { property: "og:title", content: "ملف المركبة | صبري لخدمة الزيوت" },
      { property: "og:description", content: "سجل صيانة كامل لكل مركبة مع تذكيرات تلقائية." },
    ],
  }),
  component: VehicleDetail,
});

function VehicleDetail() {
  const { vehicleId } = useParams({ from: "/_authenticated/vehicles/$vehicleId" });
  const { t } = useI18n();
  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: services } = useServices(vehicleId);
  const { data: settings } = useSettings();

  if (isLoading) return <p className="py-20 text-center text-muted-foreground">…</p>;
  if (!vehicle) return <p className="py-20 text-center text-muted-foreground">{t("noData")}</p>;

  const last = services?.[0] ?? null;
  const next = computeNext(vehicle, last, services ?? []);

  const statusLabel: Record<ServiceStatus, string> = {
    normal: t("normal"),
    soon: t("dueSoon"),
    overdue: t("overdueStatus"),
    unknown: t("noData"),
  };
  const publicUrl = typeof window !== "undefined" ? `${window.location.origin}/v/${vehicle.id}` : "";

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/vehicles" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {t("vehicles")}
        </Link>
        <div className="flex flex-wrap gap-2">
          <VehicleDialog vehicle={vehicle} trigger={<Button variant="outline">{t("edit")}</Button>} />
          <DeleteButton table="vehicles" id={vehicle.id} label={t("delete")} />
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" />
            {t("print")}
          </Button>
          <ServiceDialog
            vehicleId={vehicle.id}
            trigger={
              <Button className="glow-red">
                <Plus className="size-4" />
                {t("addService")}
              </Button>
            }
          />
        </div>
      </div>

      <div className="no-print grid gap-6 lg:grid-cols-3">
        <div className="surface-lux overflow-hidden rounded-2xl lg:col-span-2">
          <div className="relative h-56 bg-secondary">
            <StorageImage
              path={vehicle.image_url}
              alt={`${vehicle.brand} ${vehicle.model}`}
              className="size-full object-cover"
              fallback={
                <div className="flex size-full items-center justify-center">
                  <Car className="size-14 text-muted-foreground/40" />
                </div>
              }
            />
            <span
              className={cn(
                "absolute top-4 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur ltr:right-4 rtl:left-4",
                statusTone[next.status],
              )}
            >
              {statusLabel[next.status]}
            </span>
          </div>
          <div className="p-6">
            <h1 className="font-display text-3xl font-bold">
              {vehicle.brand} {vehicle.model} {vehicle.year ?? ""}
            </h1>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Info label={t("plate")} value={vehicle.plate} mono />
              <Info label={t("vin")} value={vehicle.vin || "—"} mono />
              <Info label={t("mileage")} value={`${formatNumber(vehicle.mileage)} ${t("km")}`} />
              <Info label={t("fuelType")} value={vehicle.fuel_type || "—"} />
              <Info label={t("intervalKm")} value={formatNumber(vehicle.interval_km)} />
              <Info label={t("intervalMonths")} value={String(vehicle.interval_months)} />
              <Info label={t("customer")} value={vehicle.customers?.full_name ?? "—"} />
              <Info label={t("mobile")} value={vehicle.customers?.mobile ?? "—"} mono />
              <Info label={t("lastService")} value={last ? last.service_date : t("noData")} />
              <Info
                label={t("usageRate")}
                value={
                  next.kmPerDay
                    ? `${formatNumber(Math.round(next.kmPerDay * 30))} ${t("kmPerMonth")}`
                    : t("noData")
                }
              />
              <Info
                label={next.isEstimated ? t("estimatedNext") : t("nextService")}
                value={next.nextDate ? `${next.nextDate} · ${formatNumber(next.nextKm)} ${t("km")}` : t("noData")}
              />

            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="surface-lux rounded-2xl p-6 text-center">
            <div className="mb-3 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <QrIcon className="size-4 text-primary" />
              {t("qr")}
            </div>
            <div className="mx-auto w-fit rounded-xl bg-white p-3">
              <QrCode value={publicUrl} size={170} />
            </div>
            <p className="mt-3 break-all text-xs text-muted-foreground" dir="ltr">
              {publicUrl}
            </p>
          </div>

          <div className="surface-lux rounded-2xl p-6">
            <p className="text-sm text-muted-foreground">{t("nextService")}</p>
            <p className="font-display mt-2 text-2xl font-bold text-primary">
              {next.nextKm ? `${formatNumber(next.nextKm)} ${t("km")}` : t("noData")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{next.nextDate ?? "—"}</p>
            {next.kmLeft !== null ? (
              <p className="mt-3 flex items-center gap-2 text-sm">
                <Gauge className="size-4 text-muted-foreground" />
                {formatNumber(Math.abs(next.kmLeft))} {t("km")} · {Math.abs(next.daysLeft ?? 0)} d
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="no-print surface-lux rounded-2xl p-6">
        <h2 className="font-display mb-4 text-lg font-semibold">{t("history")}</h2>
        <div className="space-y-3">
          {(services ?? []).length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("noData")}</p>
          ) : (
            services!.map((s) => (
              <div key={s.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">
                    {s.service_date} · {formatNumber(s.mileage)} {t("km")}
                  </p>
                  <div className="flex gap-1">
                    <ServiceDialog service={s} trigger={<Button variant="ghost" size="sm">{t("edit")}</Button>} />
                    <DeleteButton table="services" id={s.id} label={t("delete")} />
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {[
                    s.oil_brand && `${t("oilBrand")}: ${s.oil_brand}`,
                    s.oil_viscosity && `${t("viscosity")}: ${s.oil_viscosity}`,
                    s.oil_quantity && `${t("quantity")}: ${s.oil_quantity}`,
                    s.oil_filter && t("oilFilter"),
                    s.air_filter && t("airFilter"),
                    s.cabin_filter && t("cabinFilter"),
                    s.fuel_filter && t("fuelFilter"),
                    s.mechanic && `${t("mechanic")}: ${s.mechanic}`,
                  ]
                    .filter(Boolean)
                    .map((chip) => (
                      <span key={String(chip)} className="rounded-lg bg-secondary px-2 py-1">
                        {chip}
                      </span>
                    ))}
                </div>
                {s.notes ? <p className="mt-2 text-xs text-muted-foreground">{s.notes}</p> : null}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Small stick-on sticker (60x90mm) */}
      <div className="print-card hidden">
        <div className="print-sticker">
          <div className="ps-head">
            <img src={logoAsset.url} alt="" className="ps-logo" />
            <div className="ps-head-txt">
              <p className="ps-garage">{settings?.name || t("appName")}</p>
              <p className="ps-tag">{settings?.phone || settings?.whatsapp || ""}</p>
            </div>
          </div>

          <div className="ps-id">
            <p className="ps-customer">{vehicle.customers?.full_name ?? "—"}</p>
            <p className="ps-vehicle">
              {vehicle.brand} {vehicle.model} {vehicle.year ?? ""}
            </p>
            <p className="ps-plate">{vehicle.plate}</p>
          </div>

          <div className="ps-qr">
            <QrCode value={publicUrl} size={112} />
          </div>
          <p className="ps-scan">امسح الكود لعرض سجل الصيانة</p>

          <div className="ps-rows">
            <div className="ps-row">
              <span>{t("lastService")}</span>
              <b>{last?.service_date ?? "—"}</b>
            </div>
            <div className="ps-row">
              <span>{t("mileage")}</span>
              <b dir="ltr">
                {formatNumber(last?.mileage ?? vehicle.mileage)} {t("km")}
              </b>
            </div>
            <div className="ps-row ps-hl">
              <span>{t("nextService")}</span>
              <b dir="ltr">
                {next.nextKm ? formatNumber(next.nextKm) : "—"} {t("km")}
              </b>
            </div>
            <div className="ps-row ps-hl">
              <span>{t("estimatedNext")}</span>
              <b>{next.nextDate ?? "—"}</b>
            </div>
            <div className="ps-row">
              <span>{t("oilBrand")}</span>
              <b>
                {last?.oil_brand || "—"} {last?.oil_viscosity ?? ""}
              </b>
            </div>
          </div>

          <div className="ps-foot">
            <span className="ps-addr">{settings?.address || ""}</span>
            <span className="ps-date" dir="ltr">{format(new Date(), "yyyy-MM-dd")}</span>
          </div>
        </div>
      </div>

    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-1 font-semibold", mono && "font-mono")} dir={mono ? "ltr" : undefined}>
        {value}
      </p>
    </div>
  );
}
