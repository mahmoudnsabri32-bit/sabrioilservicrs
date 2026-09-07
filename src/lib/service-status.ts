import { addMonths, differenceInCalendarDays, format, parseISO } from "date-fns";
import type { Tables } from "@/integrations/supabase/types";

export type Customer = Tables<"customers">;
export type Vehicle = Tables<"vehicles">;
export type Service = Tables<"services">;
export type GarageSettings = Tables<"garage_settings">;

export type ServiceStatus = "normal" | "soon" | "overdue" | "unknown";

export type NextService = {
  status: ServiceStatus;
  nextKm: number | null;
  nextDate: string | null;
  daysLeft: number | null;
  kmLeft: number | null;
  /** معدل الاستخدام التقديري (كم/يوم) محسوب من سجل الخدمات */
  kmPerDay: number | null;
  /** مصدر المعدل: سجل هذه المركبة أو سجل العميل الكلي (عند تغيير السيارة) */
  kmPerDaySource: "vehicle" | "customer" | null;
  /** التاريخ المتوقع للوصول لعداد التغيير القادم بناءً على معدل الاستخدام */
  estimatedDate: string | null;
  /** هل التاريخ النهائي مأخوذ من الاحتساب التقديري بدل الفترة الثابتة */
  isEstimated: boolean;
};

type ServiceLike = Pick<Service, "service_date" | "mileage" | "next_km" | "next_date">;

/** يحسب معدل الكيلومترات اليومي من سجل خدمات نفس المركبة */
export function computeKmPerDay(history?: ServiceLike[] | null, currentMileage?: number | null): number | null {
  const list = (history ?? []).filter((s) => s && s.mileage > 0);
  if (list.length === 0) return null;

  const sorted = [...list].sort((a, b) => (a.service_date < b.service_date ? -1 : 1));
  const points = sorted.map((s) => ({ date: parseISO(s.service_date), km: s.mileage }));

  // نضيف قراءة العداد الحالية كنقطة أخيرة إذا كانت أعلى من آخر خدمة
  const lastPoint = points[points.length - 1]!;
  if (currentMileage && currentMileage > lastPoint.km) points.push({ date: new Date(), km: currentMileage });

  if (points.length < 2) return null;

  const first = points[0]!;
  const lastP = points[points.length - 1]!;
  const days = differenceInCalendarDays(lastP.date, first.date);
  const km = lastP.km - first.km;
  if (days < 14 || km <= 0) return null; // نحتاج مدة كافية لاحتساب موثوق

  const rate = km / days;
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return rate;
}

/**
 * معدل الاستخدام الكلي للعميل (كم/يوم) محسوب من كل مركباته مجتمعة.
 * يُستخدم عندما تكون المركبة الحالية جديدة وبدون سجل كافٍ (العميل غيّر سيارته).
 */
export function computeCustomerKmPerDay(
  perVehicle: { history?: ServiceLike[] | null; mileage?: number | null | undefined }[],
): number | null {
  let totalKm = 0;
  let totalDays = 0;
  for (const v of perVehicle) {
    const points = (v.history ?? [])
      .filter((s) => s && s.mileage > 0)
      .sort((a, b) => (a.service_date < b.service_date ? -1 : 1))
      .map((s) => ({ date: parseISO(s.service_date), km: s.mileage }));
    if (points.length === 0) continue;
    const lastPoint = points[points.length - 1]!;
    if (v.mileage && v.mileage > lastPoint.km) points.push({ date: new Date(), km: v.mileage });
    if (points.length < 2) continue;
    const days = differenceInCalendarDays(points[points.length - 1]!.date, points[0]!.date);
    const km = points[points.length - 1]!.km - points[0]!.km;
    if (days < 14 || km <= 0) continue;
    totalKm += km;
    totalDays += days;
  }
  if (totalDays < 14 || totalKm <= 0) return null;
  const rate = totalKm / totalDays;
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

/** يبني خريطة معدل الاستخدام التقديري لكل عميل من كل مركباته وخدماته */
export function buildCustomerRates(
  vehicles: { id: string; customer_id: string; mileage?: number | null }[],
  services: (ServiceLike & { vehicle_id: string })[],
): Map<string, number> {
  const byCustomer = new Map<string, { history: ServiceLike[]; mileage?: number | null | undefined }[]>();
  for (const v of vehicles) {
    const list = byCustomer.get(v.customer_id) ?? [];
    list.push({ history: services.filter((s) => s.vehicle_id === v.id), mileage: v.mileage });
    byCustomer.set(v.customer_id, list);
  }
  const out = new Map<string, number>();
  for (const [cid, per] of byCustomer) {
    const r = computeCustomerKmPerDay(per);
    if (r != null) out.set(cid, r);
  }
  return out;
}

export function computeNext(
  vehicle: Pick<Vehicle, "mileage" | "interval_km" | "interval_months">,
  last?: ServiceLike | null,
  history?: ServiceLike[] | null,
  /** معدل العميل التقديري (كم/يوم) من كل مركباته — احتياطي عند غياب سجل المركبة */
  customerKmPerDay?: number | null,
): NextService {
  if (!last)
    return {
      status: "unknown",
      nextKm: null,
      nextDate: null,
      daysLeft: null,
      kmLeft: null,
      kmPerDay: null,
      kmPerDaySource: null,
      estimatedDate: null,
      isEstimated: false,
    };

  const nextKm = last.next_km ?? last.mileage + (vehicle.interval_km || 5000);
  const intervalDate =
    last.next_date ?? format(addMonths(parseISO(last.service_date), vehicle.interval_months || 6), "yyyy-MM-dd");

  const ownRate = computeKmPerDay(history ?? [last], vehicle.mileage);
  const kmPerDay = ownRate ?? customerKmPerDay ?? null;
  const kmPerDaySource: NextService["kmPerDaySource"] = ownRate ? "vehicle" : kmPerDay ? "customer" : null;

  let estimatedDate: string | null = null;
  if (kmPerDay) {
    const remaining = nextKm - (vehicle.mileage || 0);
    const daysToGo = Math.round(remaining / kmPerDay);
    estimatedDate = format(new Date(Date.now() + daysToGo * 86400000), "yyyy-MM-dd");
  }

  // نأخذ الأقرب بين الفترة الثابتة والتقدير حسب الاستخدام الفعلي
  const isEstimated = !!estimatedDate && estimatedDate < intervalDate;
  const nextDate = isEstimated ? estimatedDate! : intervalDate;

  const daysLeft = differenceInCalendarDays(parseISO(nextDate), new Date());
  const kmLeft = nextKm - (vehicle.mileage || 0);

  let status: ServiceStatus = "normal";
  if (daysLeft < 0 || kmLeft <= 0) status = "overdue";
  else if (daysLeft <= 21 || kmLeft <= 500) status = "soon";

  return { status, nextKm, nextDate, daysLeft, kmLeft, kmPerDay, kmPerDaySource, estimatedDate, isEstimated };
}


export const statusTone: Record<ServiceStatus, string> = {
  normal: "bg-success/15 text-success border-success/30",
  soon: "bg-warning/15 text-warning border-warning/30",
  overdue: "bg-primary/15 text-primary border-primary/40",
  unknown: "bg-muted text-muted-foreground border-border",
};

export function formatNumber(n: number | null | undefined) {
  return new Intl.NumberFormat("en-US").format(n ?? 0);
}
