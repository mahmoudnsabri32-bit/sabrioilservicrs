import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { format } from "date-fns";
import { ArrowLeft, Car, Gauge, Phone, Plus, Printer, QrCode as QrIcon } from "lucide-react";
import { useServices, useSettings, useVehicle, useVehicles } from "@/lib/data";
import { buildCustomerRates, computeCustomerKmPerDay, computeNext, formatNumber, statusTone, type ServiceStatus } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { ServiceDialog } from "@/components/ServiceDialog";
import { VehicleDialog } from "@/components/VehicleDialog";
import { DeleteButton } from "@/components/CustomerDialog";
import { StorageImage } from "@/components/StorageImage";
import { QrCode } from "@/components/QrCode";
import { PrintPreviewDialog, ServiceSticker, type StickerData } from "@/components/ServiceSticker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/vehicles/$vehicleId")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "ملف المركبة | Sabri Oil Services" },
      { name: "description", content: "تفاصيل المركبة، سجل تغيير الزيت، رمز QR وبطاقة الخدمة القابلة للطباعة." },
      { property: "og:title", content: "ملف المركبة | Sabri Oil Services" },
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
  const { data: allVehicles } = useVehicles();
  const { data: allServices } = useServices();

  if (isLoading) return <p className="py-20 text-center text-muted-foreground">…</p>;
  if (!vehicle) return <p className="py-20 text-center text-muted-foreground">{t("noData")}</p>;

  const last = services?.[0] ?? null;
  const customerRate = (() => {
    const siblings = (allVehicles ?? []).filter((v) => v.customer_id === vehicle.customer_id);
    return computeCustomerKmPerDay(
      siblings.map((v) => ({
        history: (allServices ?? []).filter((s) => s.vehicle_id === v.id),
        mileage: v.mileage,
      })),
    );
  })();
  const next = computeNext(vehicle, last, services ?? [], customerRate);

  const statusLabel: Record<ServiceStatus, string> = {
    normal: t("normal"),
    soon: t("dueSoon"),
    overdue: t("overdueStatus"),
    unknown: t("noData"),
  };
  const publicUrl = typeof window !== "undefined" ? `${window.location.origin}/v/${vehicle.id}` : "";

  const stickerData: StickerData = {
    customerName: vehicle.customers?.full_name ?? "—",
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    plate: vehicle.plate,
    mileage: vehicle.mileage,
    lastDate: last?.service_date ?? null,
    lastMileage: last?.mileage ?? null,
    oilBrand: last?.oil_brand ?? null,
    oilViscosity: last?.oil_viscosity ?? null,
    publicUrl,
    next,
    settings,
  };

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
          <PrintPreviewDialog
            data={stickerData}
            trigger={
              <Button variant="outline">
                <Printer className="size-4" />
                {t("printPreview")}
              </Button>
            }
          />
          <ServiceDialog
            vehicleId={vehicle.id}
            trigger={
              <Button className="">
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
                "absolute top-4 rounded-full border px-3 py-1 text-xs font-semibold ltr:right-4 rtl:left-4",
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
                    ? `${formatNumber(Math.round(next.kmPerDay * 30))} ${t("kmPerMonth")}${
                        next.kmPerDaySource === "customer" ? ` · ${t("fromCustomerHistory")}` : ""
                      }`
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
            <div className="red-gradient  mx-auto w-fit rounded-3xl p-[2px]">
              <div className="rounded-[calc(1.5rem-1px)] bg-white p-3">
                <QrCode value={publicUrl} size={170} />
              </div>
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
                    s.oil_filter_changed && `✓ ${t("oilFilter")}${s.oil_filter ? `: ${s.oil_filter}` : ""}`,
                    s.air_filter_changed && `✓ ${t("airFilter")}${s.air_filter ? `: ${s.air_filter}` : ""}`,
                    s.cabin_filter_changed && `✓ ${t("cabinFilter")}${s.cabin_filter ? `: ${s.cabin_filter}` : ""}`,
                    s.fuel_filter_changed && `✓ ${t("fuelFilter")}${s.fuel_filter ? `: ${s.fuel_filter}` : ""}`,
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
        <ServiceSticker data={stickerData} />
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
