import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Car, Gauge, MapPin, Phone, User, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { computeNext, formatNumber, type Service, type Vehicle } from "@/lib/service-status";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/BrandLogo";

export const Route = createFileRoute("/v/$vehicleId")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "بطاقة خدمة المركبة | صبري لخدمة الزيوت" },
      { name: "description", content: "بطاقة خدمة رقمية تعرض بيانات العميل وسجل تغيير الزيت وموعد الصيانة القادم." },
      { property: "og:title", content: "بطاقة خدمة المركبة | صبري لخدمة الزيوت" },
      { property: "og:description", content: "امسح رمز QR لمعرفة سجل الخدمات وموعد تغيير الزيت القادم لسيارتك." },
    ],
  }),
  component: PublicCard,
});

type Card = {
  vehicle?: Omit<Vehicle, "vin">;
  customer_name?: string;
  garage?: { name: string; phone: string; whatsapp: string; address: string; maps_url: string };
  services?: Service[];
} | null;

function PublicCard() {
  const { vehicleId } = useParams({ from: "/v/$vehicleId" });
  const { data, isLoading } = useQuery({
    queryKey: ["public-card", vehicleId],
    queryFn: async (): Promise<Card> => {
      const { data, error } = await supabase.rpc("public_vehicle_card", { _vehicle_id: vehicleId });
      if (error) throw error;
      return data as Card;
    },
  });

  const vehicle = data?.vehicle;
  const services = data?.services ?? [];
  const last = services[0] ?? null;
  const next = vehicle
    ? computeNext(vehicle, last, services)
    : {
        status: "unknown" as const,
        nextKm: null,
        nextDate: null,
        daysLeft: null,
        kmLeft: null,
        kmPerDay: null,
        estimatedDate: null,
        isEstimated: false,
      };


  const statusText: Record<string, string> = {
    normal: "الصيانة سليمة",
    soon: "اقترب موعد تغيير الزيت",
    overdue: "تغيير الزيت متأخر",
    unknown: "لا توجد بيانات خدمة",
  };

  return (
    <div className="relative min-h-screen bg-background px-4 py-10">
      <div className="carbon-panel absolute inset-0" />
      <div className="red-gradient absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full opacity-20 blur-3xl" />

      <main className="relative z-10 mx-auto w-full max-w-md space-y-5">
        <header className="text-center">
          <div className="red-gradient glow-red mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl">
            <Droplets className="size-7 text-primary-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">{data?.garage?.name || "صبري لخدمة الزيوت"}</h1>
          <p className="text-sm text-white/50">بطاقة الخدمة الرقمية</p>
        </header>

        {isLoading ? (
          <p className="py-16 text-center text-white/60">…</p>
        ) : !vehicle ? (
          <p className="surface-lux rounded-2xl p-8 text-center text-muted-foreground">لا توجد بيانات لهذه المركبة</p>
        ) : (
          <>
            <section className="surface-lux stat-rise rounded-2xl p-6">
              <div className="flex items-center gap-3">
                <Car className="size-6 text-primary" />
                <div>
                  <p className="font-display text-xl font-bold">
                    {vehicle.brand} {vehicle.model} {vehicle.year ?? ""}
                  </p>
                  <p className="font-mono text-sm text-muted-foreground" dir="ltr">
                    {vehicle.plate}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <User className="size-4" /> {data?.customer_name || "—"}
                </p>
                <p className="flex items-center gap-2">
                  <Gauge className="size-4" /> {formatNumber(vehicle.mileage)} كم
                </p>
              </div>
            </section>

            <section
              className={cn(
                "stat-rise rounded-2xl border p-6 text-center",
                next.status === "overdue"
                  ? "border-primary/40 bg-primary/10"
                  : next.status === "soon"
                    ? "border-warning/40 bg-warning/10"
                    : next.status === "normal"
                      ? "border-success/40 bg-success/10"
                      : "border-border bg-card",
              )}
            >
              <p className="font-display text-lg font-bold">{statusText[next.status]}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                التغيير القادم: {next.nextKm ? `${formatNumber(next.nextKm)} كم` : "—"} · {next.nextDate ?? "—"}
              </p>
              {next.kmPerDay ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  معدل استخدامك: {formatNumber(Math.round(next.kmPerDay * 30))} كم شهرياً
                  {next.isEstimated ? " · الموعد محسوب تقديرياً حسب استخدامك" : ""}
                </p>
              ) : null}

            </section>

            <section className="surface-lux stat-rise rounded-2xl p-6">
              <h2 className="font-display mb-3 flex items-center gap-2 text-lg font-semibold">
                <Wrench className="size-4 text-primary" /> سجل الخدمات ({services.length})
              </h2>
              {services.length === 0 ? (
                <p className="text-sm text-muted-foreground">لا يوجد سجل خدمة بعد</p>
              ) : (
                <div className="space-y-3">
                  {services.map((s) => (
                    <div key={s.id} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span>{s.service_date}</span>
                        <span className="font-mono" dir="ltr">
                          {formatNumber(s.mileage)} km
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        {[
                          s.oil_brand && `الزيت: ${s.oil_brand}`,
                          s.oil_viscosity && `اللزوجة: ${s.oil_viscosity}`,
                          s.oil_quantity ? `الكمية: ${s.oil_quantity} لتر` : null,
                          s.oil_filter && "فلتر زيت",
                          s.air_filter && "فلتر هواء",
                          s.cabin_filter && "فلتر مكيف",
                          s.fuel_filter && "فلتر بنزين",
                          s.mechanic && `الفني: ${s.mechanic}`,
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
                  ))}
                </div>
              )}
            </section>

            <section className="grid grid-cols-2 gap-3">
              <a
                href={`tel:${data?.garage?.phone ?? ""}`}
                className="surface-lux flex items-center justify-center gap-2 rounded-2xl p-4 text-sm font-semibold transition-colors hover:border-primary/40"
              >
                <Phone className="size-4 text-primary" /> اتصل بنا
              </a>
              <a
                href={data?.garage?.maps_url || "#"}
                target="_blank"
                rel="noreferrer"
                className="surface-lux flex items-center justify-center gap-2 rounded-2xl p-4 text-sm font-semibold transition-colors hover:border-primary/40"
              >
                <MapPin className="size-4 text-primary" /> الموقع
              </a>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
