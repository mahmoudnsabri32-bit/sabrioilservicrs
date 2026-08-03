import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Car, Droplets, Gauge, MapPin, Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatNumber } from "@/lib/service-status";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/v/$vehicleId")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "بطاقة خدمة المركبة | صبري لخدمة الزيوت" },
      { name: "description", content: "بطاقة خدمة رقمية تعرض آخر تغيير زيت وموعد الصيانة القادم لمركبتك." },
      { property: "og:title", content: "بطاقة خدمة المركبة | صبري لخدمة الزيوت" },
      { property: "og:description", content: "امسح رمز QR لمعرفة موعد تغيير الزيت القادم لسيارتك." },
    ],
  }),
  component: PublicCard,
});

type Card = {
  vehicle?: { plate: string; brand: string; model: string; year: number | null; mileage: number };
  garage?: { name: string; phone: string; whatsapp: string; address: string; maps_url: string };
  last_service?: {
    service_date: string;
    mileage: number;
    oil_brand: string | null;
    oil_viscosity: string | null;
  } | null;
  next?: { next_km: number | null; next_date: string | null; status: string } | null;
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

  const status = data?.next?.status ?? "unknown";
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
        ) : !data?.vehicle ? (
          <p className="surface-lux rounded-2xl p-8 text-center text-muted-foreground">لا توجد بيانات لهذه المركبة</p>
        ) : (
          <>
            <section className="surface-lux stat-rise rounded-2xl p-6">
              <div className="flex items-center gap-3">
                <Car className="size-6 text-primary" />
                <div>
                  <p className="font-display text-xl font-bold">
                    {data.vehicle.brand} {data.vehicle.model} {data.vehicle.year ?? ""}
                  </p>
                  <p className="font-mono text-sm text-muted-foreground" dir="ltr">
                    {data.vehicle.plate}
                  </p>
                </div>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Gauge className="size-4" /> {formatNumber(data.vehicle.mileage)} كم
              </p>
            </section>

            <section
              className={cn(
                "stat-rise rounded-2xl border p-6 text-center",
                status === "overdue"
                  ? "border-primary/40 bg-primary/10"
                  : status === "soon"
                    ? "border-warning/40 bg-warning/10"
                    : "border-success/40 bg-success/10",
              )}
            >
              <p className="font-display text-lg font-bold">{statusText[status]}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                التغيير القادم: {data.next?.next_km ? `${formatNumber(data.next.next_km)} كم` : "—"} ·{" "}
                {data.next?.next_date ?? "—"}
              </p>
            </section>

            <section className="surface-lux stat-rise space-y-2 rounded-2xl p-6">
              <h2 className="font-display mb-2 text-lg font-semibold">آخر تغيير زيت</h2>
              {data.last_service ? (
                <>
                  <Row label="التاريخ" value={data.last_service.service_date} />
                  <Row label="العداد" value={`${formatNumber(data.last_service.mileage)} كم`} />
                  <Row label="نوع الزيت" value={data.last_service.oil_brand || "—"} />
                  <Row label="اللزوجة" value={data.last_service.oil_viscosity || "—"} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">لا يوجد سجل خدمة بعد</p>
              )}
            </section>

            <section className="grid grid-cols-2 gap-3">
              <a
                href={`tel:${data.garage?.phone ?? ""}`}
                className="surface-lux flex items-center justify-center gap-2 rounded-2xl p-4 text-sm font-semibold transition-colors hover:border-primary/40"
              >
                <Phone className="size-4 text-primary" /> اتصل بنا
              </a>
              <a
                href={data.garage?.maps_url || "#"}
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
