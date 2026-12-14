import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ar" | "en";

const dict = {
  appName: { ar: "Sabri Oil Services", en: "Sabri Oil Services" },
  registerMaintenance: { ar: "تسجيل صيانة", en: "Record maintenance" },
  addCar: { ar: "إضافة سيارة", en: "Add vehicle" },
  smartCardTitle: { ar: "بطاقة خدمة سيارتك", en: "Your vehicle service card" },
  bookWhatsapp: { ar: "احجز واتساب", en: "Book via WhatsApp" },
  bookingMessage: { ar: "مرحباً، أرغب بحجز موعد لصيانة سيارتي", en: "Hello, I would like to book a vehicle service" },
  call: { ar: "اتصل", en: "Call" },
  scanHint: { ar: "امسح الكود لعرض سجل الصيانة", en: "Scan for your service history" },
  remainingKm: { ar: "كم متبقي", en: "km remaining" },
  noServiceHistory: { ar: "لا يوجد سجل خدمة بعد", en: "No service history yet" },
  serviceHealthy: { ar: "الصيانة سليمة", en: "Service up to date" },
  tagline: { ar: "خدمة تغيير الزيت والصيانة الاحترافية", en: "Premium oil change & maintenance" },
  login: { ar: "تسجيل الدخول", en: "Sign in" },
  signup: { ar: "إنشاء حساب", en: "Create account" },
  email: { ar: "البريد الإلكتروني", en: "Email" },
  password: { ar: "كلمة المرور", en: "Password" },
  fullName: { ar: "الاسم الكامل", en: "Full name" },
  logout: { ar: "تسجيل الخروج", en: "Sign out" },
  dashboard: { ar: "لوحة التحكم", en: "Dashboard" },
  customers: { ar: "العملاء", en: "Customers" },
  vehicles: { ar: "المركبات", en: "Vehicles" },
  services: { ar: "الخدمات", en: "Services" },
  reports: { ar: "التقارير", en: "Reports" },
  settings: { ar: "الإعدادات", en: "Settings" },
  totalCustomers: { ar: "إجمالي العملاء", en: "Total customers" },
  totalVehicles: { ar: "إجمالي المركبات", en: "Total vehicles" },
  todayServices: { ar: "خدمات اليوم", en: "Today's services" },
  upcoming: { ar: "تغييرات زيت قادمة", en: "Upcoming oil changes" },
  overdue: { ar: "خدمات متأخرة", en: "Overdue services" },
  searchVehicle: { ar: "بحث عن مركبة", en: "Search vehicle" },
  searchPlaceholder: {
    ar: "ابحث برقم اللوحة، اسم العميل، الهاتف أو الموديل...",
    en: "Search by plate, customer, phone or model...",
  },
  addCustomer: { ar: "إضافة عميل", en: "Add customer" },
  addVehicle: { ar: "إضافة مركبة", en: "Add vehicle" },
  addService: { ar: "تسجيل خدمة", en: "New service" },
  mobile: { ar: "رقم الجوال", en: "Mobile" },
  whatsapp: { ar: "واتساب", en: "WhatsApp" },
  notes: { ar: "ملاحظات", en: "Notes" },
  brand: { ar: "الماركة", en: "Brand" },
  model: { ar: "الموديل", en: "Model" },
  year: { ar: "سنة الصنع", en: "Year" },
  plate: { ar: "رقم اللوحة", en: "Plate number" },
  vin: { ar: "رقم الهيكل (VIN)", en: "VIN" },
  mileage: { ar: "العداد الحالي", en: "Current mileage" },
  fuelType: { ar: "نوع الوقود", en: "Fuel type" },
  image: { ar: "صورة المركبة", en: "Vehicle image" },
  customer: { ar: "العميل", en: "Customer" },
  serviceDate: { ar: "تاريخ الخدمة", en: "Service date" },
  oilBrand: { ar: "نوع الزيت", en: "Oil brand" },
  viscosity: { ar: "اللزوجة", en: "Viscosity" },
  quantity: { ar: "الكمية (لتر)", en: "Quantity (L)" },
  oilFilter: { ar: "فلتر الزيت", en: "Oil filter" },
  airFilter: { ar: "فلتر الهواء", en: "Air filter" },
  cabinFilter: { ar: "فلتر المكيف", en: "Cabin filter" },
  fuelFilter: { ar: "فلتر البنزين", en: "Fuel filter" },
  filtersChanged: { ar: "الفلاتر المُغيّرة", en: "Filters changed" },
  filterChanged: { ar: "تم التغيير", en: "Changed" },
  coolant: { ar: "سائل التبريد", en: "Coolant" },
  brakeFluid: { ar: "زيت الفرامل", en: "Brake fluid" },
  transmissionOil: { ar: "زيت الجير", en: "Transmission oil" },
  differentialOil: { ar: "زيت الديفرنشل", en: "Differential oil" },
  mechanic: { ar: "اسم الفني", en: "Mechanic" },
  save: { ar: "حفظ", en: "Save" },
  cancel: { ar: "إلغاء", en: "Cancel" },
  edit: { ar: "تعديل", en: "Edit" },
  delete: { ar: "حذف", en: "Delete" },
  print: { ar: "طباعة البطاقة", en: "Print card" },
  qr: { ar: "رمز QR", en: "QR code" },
  history: { ar: "سجل الخدمات", en: "Service history" },
  lastService: { ar: "آخر تغيير زيت", en: "Last oil change" },
  nextService: { ar: "التغيير القادم", en: "Next oil change" },
  intervalKm: { ar: "كل (كم)", en: "Every (km)" },
  intervalMonths: { ar: "كل (شهر)", en: "Every (months)" },
  normal: { ar: "سليم", en: "Normal" },
  dueSoon: { ar: "قريب الاستحقاق", en: "Due soon" },
  overdueStatus: { ar: "متأخر", en: "Overdue" },
  noData: { ar: "لا توجد بيانات", en: "No data yet" },
  usageRate: { ar: "معدل الاستخدام", en: "Usage rate" },
  kmPerDay: { ar: "كم/يوم", en: "km/day" },
  kmPerMonth: { ar: "كم/شهر", en: "km/month" },
  estimatedNext: { ar: "التغيير القادم (تقديري)", en: "Next change (estimated)" },
  fromCustomerHistory: { ar: "من سجل العميل", en: "from customer's history" },
  estimateNote: {
    ar: "محسوب تلقائياً حسب استخدام السيارة الفعلي",
    en: "Auto-calculated from the vehicle's actual usage",
  },

  daily: { ar: "يومي", en: "Daily" },
  weekly: { ar: "أسبوعي", en: "Weekly" },
  monthly: { ar: "شهري", en: "Monthly" },
  mostUsedOil: { ar: "أكثر الزيوت استخداماً", en: "Most used oil" },
  topCustomers: { ar: "أكثر العملاء نشاطاً", en: "Most active customers" },
  totalServices: { ar: "إجمالي الخدمات", en: "Total services" },
  exportPdf: { ar: "تصدير PDF", en: "Export PDF" },
  exportExcel: { ar: "تصدير Excel", en: "Export Excel" },
  garageName: { ar: "اسم المركز", en: "Garage name" },
  phone: { ar: "رقم الهاتف", en: "Phone" },
  address: { ar: "العنوان", en: "Address" },
  mapsLink: { ar: "رابط خرائط Google", en: "Google Maps link" },
  logo: { ar: "شعار المركز", en: "Garage logo" },
  oilBrands: { ar: "أنواع الزيوت", en: "Oil brands" },
  filterBrands: { ar: "أنواع الفلاتر", en: "Filter brands" },
  intervals: { ar: "فترات الصيانة الافتراضية", en: "Default service intervals" },
  darkMode: { ar: "الوضع الليلي", en: "Dark mode" },
  language: { ar: "اللغة", en: "Language" },
  team: { ar: "فريق العمل", en: "Team" },
  role: { ar: "الصلاحية", en: "Role" },
  admin: { ar: "مدير", en: "Admin" },
  employee: { ar: "موظف", en: "Employee" },
  vehicleCard: { ar: "بطاقة الخدمة", en: "Service card" },
  callUs: { ar: "اتصل بنا", en: "Call us" },
  location: { ar: "الموقع", en: "Location" },
  km: { ar: "كم", en: "km" },
  results: { ar: "نتيجة", en: "results" },
  backup: { ar: "نسخة احتياطية", en: "Backup" },
  reminders: { ar: "التنبيهات", en: "Reminders" },
  checkups: { ar: "الفحص الدوري", en: "Periodic check-ups" },
  checkupsTitle: { ar: "العملاء المستحقين للفحص الدوري", en: "Customers due for periodic check-up" },
  remindersDesc: { ar: "عملاء اقترب موعد صيانتهم", en: "Customers whose service is due" },
  daysBeforeShort: { ar: "يوم قبل الموعد", en: "days before due" },
  noReminders: { ar: "لا توجد تنبيهات حالياً", en: "No reminders right now" },
  sendWhatsapp: { ar: "إرسال واتساب", en: "Send WhatsApp" },
  reminderSent: { ar: "تم تسجيل إرسال التنبيه", en: "Reminder logged as sent" },
  lastReminder: { ar: "آخر تنبيه", en: "Last reminder" },
  notSentYet: { ar: "لم يتم الإرسال بعد", en: "Not sent yet" },
  noPhone: { ar: "لا يوجد رقم واتساب للعميل", en: "Customer has no WhatsApp number" },
  welcome: { ar: "ترحيب", en: "Welcome" },
  sendWelcome: { ar: "إرسال رسالة ترحيب", en: "Send welcome message" },
  welcomeNeedsVehicle: { ar: "أضف سيارة للعميل أولاً ليتم إنشاء رابط QR", en: "Add a vehicle first to generate the QR link" },
  reminderSettings: { ar: "إعدادات التنبيه", en: "Reminder settings" },
  reminderDaysBefore: { ar: "التنبيه قبل (أيام)", en: "Notify before (days)" },
  reminderTemplate: { ar: "نص رسالة واتساب", en: "WhatsApp message template" },
  templateVars: {
    ar: "متغيرات: {customer} {garage} {vehicle} {plate} {date} {next_km} {mileage} {phone} {days}",
    en: "Variables: {customer} {garage} {vehicle} {plate} {date} {next_km} {mileage} {phone} {days}",
  },
  downloadBackup: { ar: "تنزيل نسخة احتياطية", en: "Download backup" },
  inventory: { ar: "المخزون", en: "Inventory" },
  inventoryDesc: { ar: "أنواع الزيوت والفلاتر والكميات المتوفرة", en: "Oils, filters and available quantities" },
  addItem: { ar: "إضافة صنف", en: "Add item" },
  itemName: { ar: "الاسم / النوع", en: "Name / brand" },
  itemKind: { ar: "الصنف", en: "Category" },
  itemVariant: { ar: "اللزوجة / الموديل", en: "Viscosity / model" },
  itemUnit: { ar: "الوحدة", en: "Unit" },
  itemQty: { ar: "الكمية", en: "Quantity" },
  lowThreshold: { ar: "حد التنبيه", en: "Low-stock alert at" },
  lowStock: { ar: "مخزون منخفض", en: "Low stock" },
  outOfStock: { ar: "نفد المخزون", en: "Out of stock" },
  inStock: { ar: "متوفر", en: "In stock" },
  lowStockAlert: { ar: "تنبيه: كمية قليلة متبقية", en: "Alert: low quantity remaining" },
  stockDeducted: { ar: "تم خصم الكمية من المخزون", en: "Stock deducted automatically" },
  kindOil: { ar: "زيت", en: "Oil" },
  kindOilFilter: { ar: "فلتر زيت", en: "Oil filter" },
  kindAirFilter: { ar: "فلتر هواء", en: "Air filter" },
  kindCabinFilter: { ar: "فلتر مكيف", en: "Cabin filter" },
  kindFuelFilter: { ar: "فلتر بنزين", en: "Fuel filter" },
  kindOther: { ar: "أخرى", en: "Other" },
  addStock: { ar: "إضافة كمية", en: "Add stock" },
  allItems: { ar: "كل الأصناف", en: "All items" },
  engine: { ar: "المحرك", en: "Engine" },
  oilCapacity: { ar: "سعة الزيت", en: "Oil capacity" },
  catalogHint: { ar: "حسب كتالوج الشركة (شامل الفلتر)", en: "Per manufacturer data (incl. filter)" },
  litre: { ar: "لتر", en: "L" },
  notInCatalog: { ar: "غير موجود في الكتالوج — أدخل الكمية يدوياً", en: "Not in catalog — enter quantity manually" },
  autoFilled: { ar: "تمت التعبئة تلقائياً حسب نوع السيارة", en: "Auto-filled from the vehicle type" },
  welcomeTemplate: { ar: "نص رسالة الترحيب", en: "Welcome message template" },
  welcomeVars: {
    ar: "متغيرات: {customer} {garage} {vehicle} {plate} {link} {phone} {address}",
    en: "Variables: {customer} {garage} {vehicle} {plate} {link} {phone} {address}",
  },
  printPreview: { ar: "معاينة الطباعة", en: "Print preview" },
  printNow: { ar: "طباعة الآن", en: "Print now" },
  close: { ar: "إغلاق", en: "Close" },
  quickAccess: { ar: "وصول سريع", en: "Quick access" },
  openSection: { ar: "فتح", en: "Open" },
  stickerNote: {
    ar: "الستيكر بمقاس 60×90 مم — تأكد من ضبط حجم الورق في نافذة الطباعة",
    en: "Sticker size 60×90 mm — check the paper size in the print dialog",
  },
} as const;



export type TKey = keyof typeof dict;

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string; dir: "rtl" | "ltr" };

const I18nContext = createContext<Ctx>({ lang: "ar", setLang: () => {}, t: (k) => dict[k].ar, dir: "rtl" });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    const stored = window.localStorage.getItem("sabri-lang") as Lang | null;
    if (stored === "en" || stored === "ar") setLangState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("sabri-lang", l);
  }, []);

  const t = useCallback((k: TKey) => dict[k][lang], [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir: lang === "ar" ? "rtl" : "ltr" }}>
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
