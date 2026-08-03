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
};

export function computeNext(
  vehicle: Pick<Vehicle, "mileage" | "interval_km" | "interval_months">,
  last?: Pick<Service, "service_date" | "mileage" | "next_km" | "next_date"> | null,
): NextService {
  if (!last) return { status: "unknown", nextKm: null, nextDate: null, daysLeft: null, kmLeft: null };

  const nextKm = last.next_km ?? last.mileage + (vehicle.interval_km || 5000);
  const nextDate =
    last.next_date ?? format(addMonths(parseISO(last.service_date), vehicle.interval_months || 6), "yyyy-MM-dd");

  const daysLeft = differenceInCalendarDays(parseISO(nextDate), new Date());
  const kmLeft = nextKm - (vehicle.mileage || 0);

  let status: ServiceStatus = "normal";
  if (daysLeft < 0 || kmLeft <= 0) status = "overdue";
  else if (daysLeft <= 21 || kmLeft <= 500) status = "soon";

  return { status, nextKm, nextDate, daysLeft, kmLeft };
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
