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
    "{garage}": settings?.name || "صبري لخدمة الزيوت",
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

/** يبني رسالة ترحيبية للعميل الجديد مع رابط بطاقة QR الخاصة بسيارته */
export function buildWelcomeMessage(input: {
  customerName: string;
  vehicleLabel?: string;
  plate?: string;
  cardUrl?: string | null;
  settings?: GarageSettings | null;
}): string {
  const garage = input.settings?.name || "صبري لخدمة الزيوت";
  const lines = [
    `مرحباً ${input.customerName || ""}، أهلاً بك في ${garage} 🎉`,
    input.vehicleLabel
      ? `تم تسجيل سيارتك ${input.vehicleLabel}${input.plate ? ` (${input.plate})` : ""} في نظامنا.`
      : "تم تسجيل بياناتك في نظامنا.",
  ];
  if (input.cardUrl) {
    lines.push(
      "",
      "هذا رابط بطاقة الخدمة الخاصة بسيارتك (نفس رمز QR):",
      input.cardUrl,
      "تقدر تشوف من خلاله سجل الصيانة وموعد تغيير الزيت القادم في أي وقت.",
    );
  }
  const phone = input.settings?.phone || input.settings?.whatsapp;
  if (phone) lines.push("", `للحجز أو الاستفسار: ${phone}`);
  if (input.settings?.address) lines.push(`العنوان: ${input.settings.address}`);
  return lines.join("\n");
}
