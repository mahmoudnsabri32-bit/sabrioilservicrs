import type { GarageSettings, NextService, Vehicle } from "./service-status";
import { formatNumber } from "./service-status";

export const DEFAULT_REMINDER_TEMPLATE =
  "مرحباً {customer}، تذكير من {garage}: اقترب موعد تغيير زيت سيارتك {vehicle} ({plate}).\nالموعد التقديري: {date} أو عند {next_km} كم (العداد الحالي {mileage} كم).\nيسعدنا خدمتك، للحجز اتصل بنا: {phone}";

export type ReminderTarget = {
  vehicle: Pick<Vehicle, "id" | "brand" | "model" | "plate" | "mileage">;
  customerName: string;
  next: NextService;
};

/** يبني نص رسالة التذكير من القالب المحفوظ في الإعدادات */
export function buildReminderMessage(
  target: ReminderTarget,
  settings?: GarageSettings | null,
): string {
  const template = settings?.reminder_template?.trim() || DEFAULT_REMINDER_TEMPLATE;
  const map: Record<string, string> = {
    "{customer}": target.customerName || "-",
    "{garage}": settings?.name || "Sabri Oil Services",
    "{vehicle}": `${target.vehicle.brand} ${target.vehicle.model}`.trim(),
    "{plate}": target.vehicle.plate,
    "{date}": target.next.nextDate ?? "-",
    "{next_km}": formatNumber(target.next.nextKm),
    "{mileage}": formatNumber(target.vehicle.mileage),
    "{phone}": settings?.phone || settings?.whatsapp || "",
    "{days}": String(target.next.daysLeft ?? 0),
  };
  return Object.entries(map).reduce((acc, [k, v]) => acc.split(k).join(v), template);
}

/** ينظف الرقم ويحوله لصيغة دولية صالحة لرابط واتساب */
export function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  let digits = raw.replace(/[^\d+]/g, "").replace(/\+/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `970${digits.slice(1)}`; // افتراضي فلسطين
  return digits;
}

export function whatsappLink(phone: string | null | undefined, message: string): string | null {
  const num = normalizePhone(phone);
  if (!num) return null;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

/** هل يجب تنبيه هذه المركبة الآن حسب عدد الأيام المحددة في الإعدادات */
export function isDue(next: NextService, daysBefore: number): boolean {
  if (next.status === "overdue") return true;
  if (next.daysLeft === null) return false;
  return next.daysLeft <= daysBefore;
}

export const DEFAULT_WELCOME_TEMPLATE =
  "مرحباً {customer}، أهلاً بك في {garage} 🎉\nتم تسجيل سيارتك {vehicle} ({plate}) في نظامنا.\n\nهذا رابط بطاقة الخدمة الخاصة بسيارتك (نفس رمز QR):\n{link}\nتقدر تشوف من خلاله سجل الصيانة وموعد تغيير الزيت القادم في أي وقت.\n\nللحجز أو الاستفسار: {phone}\nالعنوان: {address}";

/** يبني رسالة ترحيبية للعميل الجديد مع رابط بطاقة QR الخاصة بسيارته (قابلة للتعديل من الإعدادات) */
export function buildWelcomeMessage(input: {
  customerName: string;
  vehicleLabel?: string;
  plate?: string;
  cardUrl?: string | null;
  settings?: GarageSettings | null;
}): string {
  const template = input.settings?.welcome_template?.trim() || DEFAULT_WELCOME_TEMPLATE;
  const map: Record<string, string> = {
    "{customer}": input.customerName || "",
    "{garage}": input.settings?.name || "Sabri Oil Services",
    "{vehicle}": input.vehicleLabel || "",
    "{plate}": input.plate || "",
    "{link}": input.cardUrl || "",
    "{phone}": input.settings?.phone || input.settings?.whatsapp || "",
    "{address}": input.settings?.address || "",
  };
  const text = Object.entries(map).reduce((acc, [k, v]) => acc.split(k).join(v), template);
  return text
    .replace(/\(\s*\)/g, "")
    .split("\n")
    .filter((line, i, arr) => line.trim() !== "" || (arr[i - 1]?.trim() ?? "") !== "")
    .join("\n")
    .trim();
}
