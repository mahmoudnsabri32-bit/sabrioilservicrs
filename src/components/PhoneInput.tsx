import { Input } from "@/components/ui/input";

export const COUNTRIES = [
  { code: "970", flag: "🇵🇸", name: "فلسطين" },
  { code: "972", flag: "🇮🇱", name: "الداخل / شرائح 972" },
  { code: "962", flag: "🇯🇴", name: "الأردن" },
  { code: "20", flag: "🇪🇬", name: "مصر" },
  { code: "966", flag: "🇸🇦", name: "السعودية" },
  { code: "971", flag: "🇦🇪", name: "الإمارات" },
  { code: "965", flag: "🇰🇼", name: "الكويت" },
  { code: "974", flag: "🇶🇦", name: "قطر" },
  { code: "973", flag: "🇧🇭", name: "البحرين" },
  { code: "968", flag: "🇴🇲", name: "عُمان" },
  { code: "961", flag: "🇱🇧", name: "لبنان" },
  { code: "963", flag: "🇸🇾", name: "سوريا" },
  { code: "964", flag: "🇮🇶", name: "العراق" },
  { code: "967", flag: "🇾🇪", name: "اليمن" },
  { code: "218", flag: "🇱🇾", name: "ليبيا" },
  { code: "216", flag: "🇹🇳", name: "تونس" },
  { code: "213", flag: "🇩🇿", name: "الجزائر" },
  { code: "212", flag: "🇲🇦", name: "المغرب" },
  { code: "249", flag: "🇸🇩", name: "السودان" },
  { code: "90", flag: "🇹🇷", name: "تركيا" },
  { code: "1", flag: "🇺🇸", name: "أمريكا / كندا" },
  { code: "44", flag: "🇬🇧", name: "بريطانيا" },
  { code: "49", flag: "🇩🇪", name: "ألمانيا" },
  { code: "33", flag: "🇫🇷", name: "فرنسا" },
  { code: "39", flag: "🇮🇹", name: "إيطاليا" },
  { code: "34", flag: "🇪🇸", name: "إسبانيا" },
  { code: "31", flag: "🇳🇱", name: "هولندا" },
  { code: "46", flag: "🇸🇪", name: "السويد" },
  { code: "56", flag: "🇨🇱", name: "تشيلي" },
];

const DEFAULT_CODE = "970";
const BY_LENGTH = [...COUNTRIES].sort((a, b) => b.code.length - a.code.length);

/** يفصل الرقم المحفوظ إلى مقدمة ورقم محلي. الرقم بدون + يُعتبر فلسطين. */
function split(value: string): { code: string; local: string } {
  const v = (value || "").trim();
  const digits = v.replace(/[^\d]/g, "");
  if (v.startsWith("+") || v.startsWith("00")) {
    const intl = v.startsWith("00") ? digits.slice(2) : digits;
    const hit = BY_LENGTH.find((c) => intl.startsWith(c.code));
    if (hit) return { code: hit.code, local: intl.slice(hit.code.length) };
  }
  return { code: DEFAULT_CODE, local: digits.replace(/^0+/, "") };
}

/** حقل رقم هاتف مع اختيار مقدمة الدولة. القيمة تُحفظ بصيغة +97059xxxxxxx */
export function PhoneInput({
  value,
  onChange,
  maxLength = 30,
}: {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
}) {
  const { code, local } = split(value);
  const emit = (c: string, l: string) => {
    const clean = l.replace(/[^\d]/g, "").replace(/^0+/, "");
    onChange(clean ? `+${c}${clean}` : "");
  };
  return (
    <div className="flex gap-2" dir="ltr">
      <select
        aria-label="مقدمة الدولة"
        value={code}
        onChange={(e) => emit(e.target.value, local)}
        className="h-10 w-[8.5rem] shrink-0 rounded-md border border-input bg-background px-2 text-sm"
      >
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.flag} +{c.code} {c.name}
          </option>
        ))}
      </select>
      <Input
        type="tel"
        inputMode="numeric"
        dir="ltr"
        maxLength={maxLength}
        value={local}
        placeholder="599123456"
        onChange={(e) => emit(code, e.target.value)}
      />
    </div>
  );
}
