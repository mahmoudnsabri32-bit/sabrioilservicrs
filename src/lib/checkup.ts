import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";

export type CheckupStatus = "pending" | "sent" | "visited";

/** تاريخ الفحص الدوري = منتصف المدة بين آخر صيانة وموعد الصيانة القادمة */
export function checkupDate(serviceDate: string, nextDate: string | null | undefined): string | null {
  if (!nextDate) return null;
  const start = parseISO(serviceDate);
  const total = differenceInCalendarDays(parseISO(nextDate), start);
  if (total <= 0) return null;
  return format(addDays(start, Math.floor(total / 2)), "yyyy-MM-dd");
}

export function isCheckupDue(checkup: string | null, today: string = format(new Date(), "yyyy-MM-dd")): boolean {
  return !!checkup && checkup <= today;
}

export function buildCheckupMessage(customer: string, garage: string): string {
  return `مرحباً أستاذ/ة ${customer} 🌹

حرصاً منا على سلامة سيارتك والمحافظة على أدائها، نود دعوتك لزيارة مركزنا لإجراء فحص دوري للاطمئنان على سيارتك.

سيقوم فريقنا بفحص الأمور التالية:

• مستوى زيت المحرك.
• مستوى ماء المساحات.
• مستوى سائل تبريد المحرك (ماء الرديتر).
• فحص حالة السيارة بشكل عام.
• مراجعة المسافة المقطوعة منذ آخر صيانة والتأكد مما إذا كانت السيارة قد اقتربت من موعد الصيانة القادمة أو تجاوزته.

هدفنا التأكد من أن سيارتك بحالة ممتازة وتجنب أي أعطال مستقبلية.

نسعد بزيارتك دائماً ❤️

${garage}`;
}
