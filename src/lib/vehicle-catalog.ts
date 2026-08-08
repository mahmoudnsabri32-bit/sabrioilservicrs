/**
 * Vehicle catalog: brands -> models -> engine variants with engine-oil capacity
 * (litres, including oil filter) and factory-recommended viscosity.
 *
 * Figures follow common OEM service data. Always verify against the owner's
 * manual for rare variants; the app shows the value as a suggestion.
 */

export type EngineSpec = {
  /** Engine / variant label, e.g. "1.6 GDI" */
  engine: string;
  /** Oil capacity in litres, including the oil filter */
  litres: number;
  /** Recommended viscosity grade */
  viscosity: string;
};

export type ModelSpec = {
  model: string;
  ar: string;
  engines: EngineSpec[];
};

export type BrandSpec = {
  brand: string;
  ar: string;
  models: ModelSpec[];
};

export const vehicleCatalog: BrandSpec[] = [
  {
    brand: "Toyota",
    ar: "تويوتا",
    models: [
      { model: "Yaris", ar: "يارس", engines: [
        { engine: "1.3 (2NZ/1NR)", litres: 3.7, viscosity: "5W-30" },
        { engine: "1.5 (2NR)", litres: 3.9, viscosity: "0W-20" },
        { engine: "1.5 Hybrid", litres: 3.4, viscosity: "0W-16" },
      ] },
      { model: "Corolla", ar: "كورولا", engines: [
        { engine: "1.6 (1ZR-FE)", litres: 4.2, viscosity: "5W-30" },
        { engine: "1.8 (2ZR-FE)", litres: 4.2, viscosity: "5W-30" },
        { engine: "1.8 Hybrid", litres: 4.2, viscosity: "0W-20" },
        { engine: "2.0 (M20A)", litres: 4.6, viscosity: "0W-16" },
      ] },
      { model: "Camry", ar: "كامري", engines: [
        { engine: "2.5 (2AR-FE)", litres: 4.6, viscosity: "0W-20" },
        { engine: "2.5 (A25A)", litres: 4.8, viscosity: "0W-16" },
        { engine: "3.5 V6 (2GR)", litres: 6.1, viscosity: "0W-20" },
      ] },
      { model: "RAV4", ar: "راف فور", engines: [
        { engine: "2.0 (3ZR/M20A)", litres: 4.4, viscosity: "0W-20" },
        { engine: "2.5 (A25A)", litres: 4.8, viscosity: "0W-16" },
        { engine: "2.5 Hybrid", litres: 4.5, viscosity: "0W-16" },
      ] },
      { model: "Hilux", ar: "هايلوكس", engines: [
        { engine: "2.4 D-4D (2GD)", litres: 7.5, viscosity: "5W-30" },
        { engine: "2.8 D-4D (1GD)", litres: 7.5, viscosity: "5W-30" },
        { engine: "2.7 Petrol (2TR)", litres: 5.7, viscosity: "5W-30" },
      ] },
      { model: "Land Cruiser", ar: "لاند كروزر", engines: [
        { engine: "4.0 V6 (1GR)", litres: 6.6, viscosity: "5W-30" },
        { engine: "4.5 D V8 (1VD)", litres: 9.5, viscosity: "5W-30" },
        { engine: "3.3 D V6 (F33A)", litres: 7.4, viscosity: "0W-30" },
      ] },
      { model: "Prius", ar: "بريوس", engines: [
        { engine: "1.8 Hybrid (2ZR-FXE)", litres: 4.2, viscosity: "0W-20" },
        { engine: "2.0 Hybrid (M20A-FXS)", litres: 4.5, viscosity: "0W-16" },
      ] },
      { model: "Avalon", ar: "افالون", engines: [{ engine: "3.5 V6", litres: 6.1, viscosity: "0W-20" }] },
      { model: "C-HR", ar: "سي اتش ار", engines: [{ engine: "1.2T", litres: 4.6, viscosity: "0W-20" }, { engine: "1.8 Hybrid", litres: 4.2, viscosity: "0W-20" }] },
      { model: "Hiace", ar: "هايس", engines: [{ engine: "2.8 D (1GD)", litres: 7.5, viscosity: "5W-30" }, { engine: "2.7 Petrol", litres: 5.7, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Hyundai",
    ar: "هيونداي",
    models: [
      { model: "i10", ar: "اي 10", engines: [{ engine: "1.0", litres: 3.3, viscosity: "5W-30" }, { engine: "1.2", litres: 3.3, viscosity: "5W-30" }] },
      { model: "i20", ar: "اي 20", engines: [{ engine: "1.2", litres: 3.3, viscosity: "5W-30" }, { engine: "1.4", litres: 3.3, viscosity: "5W-30" }] },
      { model: "i30", ar: "اي 30", engines: [{ engine: "1.4T", litres: 4.0, viscosity: "5W-30" }, { engine: "1.6 GDI", litres: 4.0, viscosity: "5W-30" }] },
      { model: "Accent", ar: "اكسنت", engines: [{ engine: "1.4 (G4LC)", litres: 3.3, viscosity: "5W-30" }, { engine: "1.6 (G4FG)", litres: 3.6, viscosity: "5W-30" }] },
      { model: "Elantra", ar: "النترا", engines: [
        { engine: "1.6 (G4FG)", litres: 3.6, viscosity: "5W-30" },
        { engine: "2.0 (G4NA/G4NL)", litres: 4.0, viscosity: "5W-30" },
        { engine: "1.6 Hybrid", litres: 3.6, viscosity: "0W-20" },
      ] },
      { model: "Sonata", ar: "سوناتا", engines: [{ engine: "2.0", litres: 4.5, viscosity: "5W-30" }, { engine: "2.4 GDI", litres: 4.8, viscosity: "5W-30" }, { engine: "2.5 GDI", litres: 5.2, viscosity: "5W-30" }] },
      { model: "Tucson", ar: "توسان", engines: [
        { engine: "1.6 T-GDI", litres: 4.5, viscosity: "5W-30" },
        { engine: "2.0 (G4NA)", litres: 4.0, viscosity: "5W-30" },
        { engine: "2.0 CRDi", litres: 6.7, viscosity: "5W-30" },
      ] },
      { model: "Santa Fe", ar: "سنتافي", engines: [{ engine: "2.4 GDI", litres: 4.8, viscosity: "5W-30" }, { engine: "2.2 CRDi", litres: 6.7, viscosity: "5W-30" }] },
      { model: "Kona", ar: "كونا", engines: [{ engine: "1.6 T-GDI", litres: 4.5, viscosity: "5W-30" }, { engine: "2.0", litres: 4.0, viscosity: "5W-30" }] },
      { model: "H1 / Starex", ar: "H1 ستاركس", engines: [{ engine: "2.5 CRDi", litres: 8.0, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Kia",
    ar: "كيا",
    models: [
      { model: "Picanto", ar: "بيكانتو", engines: [{ engine: "1.0", litres: 3.3, viscosity: "5W-30" }, { engine: "1.2", litres: 3.3, viscosity: "5W-30" }] },
      { model: "Rio", ar: "ريو", engines: [{ engine: "1.4", litres: 3.3, viscosity: "5W-30" }, { engine: "1.6", litres: 3.6, viscosity: "5W-30" }] },
      { model: "Cerato / Forte", ar: "سيراتو", engines: [{ engine: "1.6 (G4FG)", litres: 3.6, viscosity: "5W-30" }, { engine: "2.0 (G4NA)", litres: 4.0, viscosity: "5W-30" }] },
      { model: "Optima / K5", ar: "اوبتيما K5", engines: [{ engine: "2.0", litres: 4.5, viscosity: "5W-30" }, { engine: "2.4 GDI", litres: 4.8, viscosity: "5W-30" }] },
      { model: "Sportage", ar: "سبورتاج", engines: [{ engine: "1.6 T-GDI", litres: 4.5, viscosity: "5W-30" }, { engine: "2.0", litres: 4.0, viscosity: "5W-30" }, { engine: "2.0 CRDi", litres: 6.7, viscosity: "5W-30" }] },
      { model: "Sorento", ar: "سورنتو", engines: [{ engine: "2.4 GDI", litres: 4.8, viscosity: "5W-30" }, { engine: "2.2 CRDi", litres: 6.7, viscosity: "5W-30" }] },
      { model: "Seltos", ar: "سيلتوس", engines: [{ engine: "1.6 T-GDI", litres: 4.5, viscosity: "5W-30" }, { engine: "2.0", litres: 4.0, viscosity: "5W-30" }] },
      { model: "Niro", ar: "نيرو", engines: [{ engine: "1.6 Hybrid", litres: 3.6, viscosity: "0W-20" }] },
    ],
  },
  {
    brand: "Mercedes-Benz",
    ar: "مرسيدس",
    models: [
      { model: "A-Class", ar: "الفئة A", engines: [{ engine: "1.3T (M282)", litres: 5.0, viscosity: "0W-20" }, { engine: "2.0T (M260)", litres: 5.8, viscosity: "0W-20" }] },
      { model: "C-Class", ar: "الفئة C", engines: [
        { engine: "1.6/2.0 (M274)", litres: 6.5, viscosity: "5W-30" },
        { engine: "2.0 (M254)", litres: 6.0, viscosity: "0W-20" },
        { engine: "2.1 CDI (OM651)", litres: 6.5, viscosity: "5W-30" },
      ] },
      { model: "E-Class", ar: "الفئة E", engines: [{ engine: "2.0 (M274)", litres: 6.5, viscosity: "5W-30" }, { engine: "3.0 V6 (M276)", litres: 8.0, viscosity: "5W-30" }, { engine: "2.0 CDI (OM654)", litres: 7.5, viscosity: "0W-30" }] },
      { model: "S-Class", ar: "الفئة S", engines: [{ engine: "3.0 (M256)", litres: 8.5, viscosity: "0W-20" }, { engine: "4.0 V8 (M177)", litres: 9.0, viscosity: "0W-40" }] },
      { model: "GLC", ar: "GLC", engines: [{ engine: "2.0 (M264)", litres: 6.5, viscosity: "5W-30" }, { engine: "2.1 CDI", litres: 6.5, viscosity: "5W-30" }] },
      { model: "Sprinter", ar: "سبرنتر", engines: [{ engine: "2.1 CDI (OM651)", litres: 8.5, viscosity: "5W-30" }, { engine: "3.0 V6 CDI", litres: 12.5, viscosity: "5W-30" }] },
      { model: "Vito", ar: "فيتو", engines: [{ engine: "2.1 CDI", litres: 8.0, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "BMW",
    ar: "بي ام دبليو",
    models: [
      { model: "1 Series", ar: "الفئة الأولى", engines: [{ engine: "1.6/2.0 (N13/B48)", litres: 5.2, viscosity: "0W-20" }, { engine: "2.0d (B47)", litres: 5.5, viscosity: "0W-30" }] },
      { model: "3 Series", ar: "الفئة الثالثة", engines: [
        { engine: "2.0 (N20)", litres: 5.2, viscosity: "5W-30" },
        { engine: "2.0 (B48)", litres: 5.25, viscosity: "0W-20" },
        { engine: "3.0 (B58)", litres: 6.5, viscosity: "0W-20" },
        { engine: "2.0d (N47/B47)", litres: 5.5, viscosity: "0W-30" },
      ] },
      { model: "5 Series", ar: "الفئة الخامسة", engines: [{ engine: "2.0 (B48)", litres: 5.25, viscosity: "0W-20" }, { engine: "3.0 (B58)", litres: 6.5, viscosity: "0W-20" }] },
      { model: "7 Series", ar: "الفئة السابعة", engines: [{ engine: "3.0 (B58)", litres: 6.5, viscosity: "0W-20" }, { engine: "4.4 V8 (N63)", litres: 8.5, viscosity: "0W-30" }] },
      { model: "X1", ar: "X1", engines: [{ engine: "2.0 (B48)", litres: 5.25, viscosity: "0W-20" }] },
      { model: "X3", ar: "X3", engines: [{ engine: "2.0 (B48)", litres: 5.25, viscosity: "0W-20" }, { engine: "3.0 (B58)", litres: 6.5, viscosity: "0W-20" }] },
      { model: "X5", ar: "X5", engines: [{ engine: "3.0 (B58)", litres: 6.5, viscosity: "0W-20" }, { engine: "4.4 V8", litres: 8.5, viscosity: "0W-30" }] },
    ],
  },
  {
    brand: "Volkswagen",
    ar: "فولكس فاجن",
    models: [
      { model: "Polo", ar: "بولو", engines: [{ engine: "1.0 TSI", litres: 4.0, viscosity: "0W-20" }, { engine: "1.6 MPI", litres: 4.0, viscosity: "5W-40" }] },
      { model: "Golf", ar: "جولف", engines: [
        { engine: "1.4 TSI (EA211)", litres: 4.0, viscosity: "5W-30" },
        { engine: "1.5 TSI", litres: 4.25, viscosity: "0W-20" },
        { engine: "2.0 TSI (EA888)", litres: 5.7, viscosity: "5W-40" },
        { engine: "2.0 TDI", litres: 4.3, viscosity: "5W-30" },
      ] },
      { model: "Passat", ar: "باسات", engines: [{ engine: "1.8/2.0 TSI", litres: 5.7, viscosity: "5W-40" }, { engine: "2.0 TDI", litres: 4.3, viscosity: "5W-30" }] },
      { model: "Tiguan", ar: "تيجوان", engines: [{ engine: "1.4 TSI", litres: 4.0, viscosity: "5W-30" }, { engine: "2.0 TSI", litres: 5.7, viscosity: "5W-40" }] },
      { model: "Transporter T5/T6", ar: "ترانسبورتر", engines: [{ engine: "2.0 TDI", litres: 6.5, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Škoda",
    ar: "سكودا",
    models: [
      { model: "Fabia", ar: "فابيا", engines: [{ engine: "1.0 TSI", litres: 4.0, viscosity: "0W-20" }] },
      { model: "Octavia", ar: "اوكتافيا", engines: [{ engine: "1.4/1.5 TSI", litres: 4.0, viscosity: "5W-30" }, { engine: "2.0 TDI", litres: 4.3, viscosity: "5W-30" }] },
      { model: "Superb", ar: "سوبيرب", engines: [{ engine: "1.8/2.0 TSI", litres: 5.7, viscosity: "5W-40" }, { engine: "2.0 TDI", litres: 4.3, viscosity: "5W-30" }] },
      { model: "Kodiaq", ar: "كودياك", engines: [{ engine: "1.4/2.0 TSI", litres: 5.7, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Audi",
    ar: "اودي",
    models: [
      { model: "A3", ar: "A3", engines: [{ engine: "1.4 TFSI", litres: 4.0, viscosity: "5W-30" }, { engine: "2.0 TFSI", litres: 5.7, viscosity: "5W-40" }, { engine: "2.0 TDI", litres: 4.3, viscosity: "5W-30" }] },
      { model: "A4", ar: "A4", engines: [{ engine: "2.0 TFSI", litres: 5.7, viscosity: "5W-40" }, { engine: "2.0 TDI", litres: 5.4, viscosity: "5W-30" }] },
      { model: "A6", ar: "A6", engines: [{ engine: "2.0 TFSI", litres: 5.7, viscosity: "5W-40" }, { engine: "3.0 TFSI V6", litres: 6.9, viscosity: "5W-40" }] },
      { model: "Q5", ar: "Q5", engines: [{ engine: "2.0 TFSI", litres: 5.7, viscosity: "5W-40" }, { engine: "2.0 TDI", litres: 5.4, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Nissan",
    ar: "نيسان",
    models: [
      { model: "Micra", ar: "ميكرا", engines: [{ engine: "1.2", litres: 3.4, viscosity: "5W-30" }] },
      { model: "Sunny", ar: "صني", engines: [{ engine: "1.5 (HR15)", litres: 3.4, viscosity: "5W-30" }, { engine: "1.6 (HR16)", litres: 4.3, viscosity: "5W-30" }] },
      { model: "Sentra", ar: "سنترا", engines: [{ engine: "1.6 (HR16)", litres: 4.3, viscosity: "5W-30" }, { engine: "2.0 (MR20)", litres: 4.3, viscosity: "5W-30" }] },
      { model: "Altima", ar: "التيما", engines: [{ engine: "2.5 (QR25)", litres: 4.8, viscosity: "0W-20" }] },
      { model: "Qashqai", ar: "قاشقاي", engines: [{ engine: "1.6 (MR16DDT)", litres: 4.4, viscosity: "5W-30" }, { engine: "2.0 (MR20)", litres: 4.3, viscosity: "5W-30" }] },
      { model: "X-Trail", ar: "اكس تريل", engines: [{ engine: "2.5 (QR25)", litres: 4.8, viscosity: "0W-20" }] },
      { model: "Navara", ar: "نافارا", engines: [{ engine: "2.3 dCi", litres: 7.0, viscosity: "5W-30" }, { engine: "2.5 dCi (YD25)", litres: 7.4, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Honda",
    ar: "هوندا",
    models: [
      { model: "Jazz / Fit", ar: "جاز", engines: [{ engine: "1.3/1.5 i-VTEC", litres: 3.6, viscosity: "0W-20" }] },
      { model: "Civic", ar: "سيفيك", engines: [{ engine: "1.5 Turbo (L15)", litres: 3.7, viscosity: "0W-20" }, { engine: "1.8 (R18)", litres: 3.9, viscosity: "0W-20" }, { engine: "2.0 (K20)", litres: 4.2, viscosity: "0W-20" }] },
      { model: "Accord", ar: "اكورد", engines: [{ engine: "1.5 Turbo", litres: 3.7, viscosity: "0W-20" }, { engine: "2.4 (K24)", litres: 4.4, viscosity: "0W-20" }] },
      { model: "CR-V", ar: "سي ار في", engines: [{ engine: "1.5 Turbo", litres: 3.7, viscosity: "0W-20" }, { engine: "2.4 (K24)", litres: 4.2, viscosity: "0W-20" }] },
    ],
  },
  {
    brand: "Mazda",
    ar: "مازدا",
    models: [
      { model: "Mazda 2", ar: "مازda 2", engines: [{ engine: "1.5 Skyactiv", litres: 4.2, viscosity: "0W-20" }] },
      { model: "Mazda 3", ar: "مازدا 3", engines: [{ engine: "1.6", litres: 4.3, viscosity: "5W-30" }, { engine: "2.0 Skyactiv", litres: 4.5, viscosity: "0W-20" }] },
      { model: "Mazda 6", ar: "مازدا 6", engines: [{ engine: "2.0 Skyactiv", litres: 4.5, viscosity: "0W-20" }, { engine: "2.5 Skyactiv", litres: 5.1, viscosity: "0W-20" }] },
      { model: "CX-5", ar: "CX-5", engines: [{ engine: "2.0 Skyactiv", litres: 4.5, viscosity: "0W-20" }, { engine: "2.5 Skyactiv", litres: 5.1, viscosity: "0W-20" }] },
    ],
  },
  {
    brand: "Mitsubishi",
    ar: "ميتسوبيشي",
    models: [
      { model: "Lancer", ar: "لانسر", engines: [{ engine: "1.6 (4A92)", litres: 4.0, viscosity: "5W-30" }, { engine: "2.0 (4B11)", litres: 4.3, viscosity: "5W-30" }] },
      { model: "Attrage", ar: "اتراج", engines: [{ engine: "1.2 (3A92)", litres: 3.3, viscosity: "0W-20" }] },
      { model: "Outlander", ar: "اوتلاندر", engines: [{ engine: "2.4 (4J12)", litres: 4.3, viscosity: "0W-20" }] },
      { model: "L200 / Triton", ar: "L200", engines: [{ engine: "2.4 DI-D (4N15)", litres: 6.7, viscosity: "5W-30" }, { engine: "2.5 DI-D (4D56)", litres: 6.9, viscosity: "5W-30" }] },
      { model: "Pajero", ar: "باجيرو", engines: [{ engine: "3.2 DI-D", litres: 6.5, viscosity: "5W-30" }, { engine: "3.0 V6", litres: 4.5, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Peugeot",
    ar: "بيجو",
    models: [
      { model: "208", ar: "208", engines: [{ engine: "1.2 PureTech", litres: 3.75, viscosity: "0W-30" }, { engine: "1.6 HDi", litres: 3.75, viscosity: "5W-30" }] },
      { model: "301", ar: "301", engines: [{ engine: "1.6 VTi", litres: 4.25, viscosity: "5W-30" }, { engine: "1.6 HDi", litres: 3.75, viscosity: "5W-30" }] },
      { model: "308", ar: "308", engines: [{ engine: "1.2 PureTech", litres: 3.75, viscosity: "0W-30" }, { engine: "1.6 BlueHDi", litres: 3.75, viscosity: "5W-30" }] },
      { model: "3008", ar: "3008", engines: [{ engine: "1.2 PureTech", litres: 3.75, viscosity: "0W-30" }, { engine: "1.6 THP", litres: 4.25, viscosity: "5W-30" }] },
      { model: "Partner", ar: "بارتنر", engines: [{ engine: "1.6 HDi", litres: 3.75, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Renault",
    ar: "رينو",
    models: [
      { model: "Clio", ar: "كليو", engines: [{ engine: "1.2 16V", litres: 4.0, viscosity: "5W-40" }, { engine: "0.9 TCe", litres: 4.3, viscosity: "5W-30" }, { engine: "1.5 dCi", litres: 4.5, viscosity: "5W-30" }] },
      { model: "Megane", ar: "ميجان", engines: [{ engine: "1.6 16V", litres: 4.8, viscosity: "5W-40" }, { engine: "1.5 dCi", litres: 4.5, viscosity: "5W-30" }] },
      { model: "Kangoo", ar: "كانجو", engines: [{ engine: "1.5 dCi", litres: 4.5, viscosity: "5W-30" }] },
      { model: "Duster", ar: "داستر", engines: [{ engine: "1.6 SCe", litres: 4.8, viscosity: "5W-30" }, { engine: "1.5 dCi", litres: 4.5, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Ford",
    ar: "فورد",
    models: [
      { model: "Fiesta", ar: "فييستا", engines: [{ engine: "1.0 EcoBoost", litres: 4.1, viscosity: "5W-20" }, { engine: "1.6", litres: 4.1, viscosity: "5W-30" }] },
      { model: "Focus", ar: "فوكس", engines: [{ engine: "1.5 EcoBoost", litres: 4.1, viscosity: "5W-20" }, { engine: "1.6 Ti-VCT", litres: 4.1, viscosity: "5W-30" }] },
      { model: "Transit", ar: "ترانزيت", engines: [{ engine: "2.0/2.2 TDCi", litres: 7.7, viscosity: "5W-30" }] },
      { model: "Ranger", ar: "رينجر", engines: [{ engine: "2.2 TDCi", litres: 6.4, viscosity: "5W-30" }, { engine: "3.2 TDCi", litres: 8.0, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Chevrolet",
    ar: "شفروليه",
    models: [
      { model: "Spark", ar: "سبارك", engines: [{ engine: "1.2", litres: 3.5, viscosity: "5W-30" }] },
      { model: "Aveo / Sonic", ar: "افيو", engines: [{ engine: "1.4", litres: 3.75, viscosity: "5W-30" }] },
      { model: "Cruze", ar: "كروز", engines: [{ engine: "1.4 Turbo", litres: 4.2, viscosity: "5W-30" }, { engine: "1.8", litres: 4.5, viscosity: "5W-30" }] },
      { model: "Captiva", ar: "كابتيفا", engines: [{ engine: "2.4", litres: 4.7, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Opel",
    ar: "اوبل",
    models: [
      { model: "Corsa", ar: "كورسا", engines: [{ engine: "1.2/1.4", litres: 3.5, viscosity: "5W-30" }] },
      { model: "Astra", ar: "استرا", engines: [{ engine: "1.4 Turbo", litres: 4.0, viscosity: "5W-30" }, { engine: "1.6 CDTi", litres: 4.5, viscosity: "5W-30" }] },
      { model: "Insignia", ar: "انسيجنيا", engines: [{ engine: "1.6/2.0 Turbo", litres: 4.5, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Škoda / Seat",
    ar: "سيات",
    models: [
      { model: "Ibiza", ar: "ابيزا", engines: [{ engine: "1.0 TSI", litres: 4.0, viscosity: "0W-20" }] },
      { model: "Leon", ar: "ليون", engines: [{ engine: "1.4/1.5 TSI", litres: 4.0, viscosity: "5W-30" }, { engine: "2.0 TDI", litres: 4.3, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Fiat",
    ar: "فيات",
    models: [
      { model: "Punto", ar: "بونتو", engines: [{ engine: "1.2/1.4", litres: 2.8, viscosity: "5W-40" }] },
      { model: "Doblo", ar: "دوبلو", engines: [{ engine: "1.6 Multijet", litres: 4.5, viscosity: "5W-30" }] },
      { model: "500", ar: "500", engines: [{ engine: "1.2", litres: 2.8, viscosity: "5W-40" }, { engine: "0.9 TwinAir", litres: 3.2, viscosity: "5W-40" }] },
    ],
  },
  {
    brand: "Suzuki",
    ar: "سوزوكي",
    models: [
      { model: "Swift", ar: "سويفت", engines: [{ engine: "1.2 Dualjet", litres: 3.1, viscosity: "0W-20" }, { engine: "1.4", litres: 4.0, viscosity: "5W-30" }] },
      { model: "Vitara", ar: "فيتارا", engines: [{ engine: "1.6", litres: 4.2, viscosity: "5W-30" }, { engine: "1.4 Boosterjet", litres: 4.2, viscosity: "0W-20" }] },
      { model: "Baleno", ar: "بالينو", engines: [{ engine: "1.4", litres: 4.0, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "MG",
    ar: "ام جي",
    models: [
      { model: "MG5", ar: "MG5", engines: [{ engine: "1.5", litres: 4.0, viscosity: "5W-30" }] },
      { model: "ZS", ar: "ZS", engines: [{ engine: "1.5", litres: 4.0, viscosity: "5W-30" }, { engine: "1.0T", litres: 3.8, viscosity: "5W-30" }] },
      { model: "HS", ar: "HS", engines: [{ engine: "1.5T", litres: 4.6, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Chery",
    ar: "شيري",
    models: [
      { model: "Tiggo 4", ar: "تيجو 4", engines: [{ engine: "1.5T", litres: 4.0, viscosity: "5W-30" }] },
      { model: "Tiggo 7", ar: "تيجو 7", engines: [{ engine: "1.5T", litres: 4.2, viscosity: "5W-30" }] },
      { model: "Tiggo 8", ar: "تيجو 8", engines: [{ engine: "1.6T", litres: 4.5, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Land Rover",
    ar: "لاند روفر",
    models: [
      { model: "Range Rover Evoque", ar: "ايفوك", engines: [{ engine: "2.0 Si4", litres: 5.6, viscosity: "5W-30" }, { engine: "2.0 TD4", litres: 6.6, viscosity: "0W-30" }] },
      { model: "Discovery Sport", ar: "ديسكفري سبورت", engines: [{ engine: "2.0 Si4", litres: 5.6, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Volvo",
    ar: "فولفو",
    models: [
      { model: "XC60", ar: "XC60", engines: [{ engine: "2.0 T5/T6", litres: 5.6, viscosity: "0W-20" }] },
      { model: "S60", ar: "S60", engines: [{ engine: "2.0 T5", litres: 5.6, viscosity: "0W-20" }] },
    ],
  },
  {
    brand: "Subaru",
    ar: "سوبارو",
    models: [
      { model: "Impreza", ar: "امبريزا", engines: [{ engine: "1.6/2.0 Boxer", litres: 4.8, viscosity: "0W-20" }] },
      { model: "Forester", ar: "فوريستر", engines: [{ engine: "2.0/2.5 Boxer", litres: 5.1, viscosity: "0W-20" }] },
    ],
  },
  {
    brand: "Isuzu",
    ar: "ايسوزو",
    models: [
      { model: "D-Max", ar: "دي ماكس", engines: [{ engine: "2.5 Ddi", litres: 6.7, viscosity: "5W-30" }, { engine: "3.0 Ddi", litres: 7.4, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Jeep",
    ar: "جيب",
    models: [
      { model: "Wrangler", ar: "رانجلر", engines: [{ engine: "3.6 V6 (Pentastar)", litres: 5.6, viscosity: "0W-20" }, { engine: "2.0T", litres: 5.2, viscosity: "0W-20" }] },
      { model: "Grand Cherokee", ar: "جراند شيروكي", engines: [{ engine: "3.6 V6", litres: 5.6, viscosity: "0W-20" }, { engine: "5.7 V8", litres: 6.6, viscosity: "5W-20" }] },
      { model: "Compass", ar: "كومباس", engines: [{ engine: "2.4 Tigershark", litres: 5.2, viscosity: "0W-20" }] },
    ],
  },
  {
    brand: "Dacia",
    ar: "داسيا",
    models: [
      { model: "Logan", ar: "لوجان", engines: [{ engine: "1.6 SCe", litres: 4.8, viscosity: "5W-30" }, { engine: "1.5 dCi", litres: 4.5, viscosity: "5W-30" }] },
      { model: "Sandero", ar: "سانديرو", engines: [{ engine: "1.0 TCe", litres: 4.3, viscosity: "5W-30" }] },
    ],
  },
  {
    brand: "Citroën",
    ar: "ستروين",
    models: [
      { model: "C3", ar: "C3", engines: [{ engine: "1.2 PureTech", litres: 3.75, viscosity: "0W-30" }] },
      { model: "C4", ar: "C4", engines: [{ engine: "1.6 VTi", litres: 4.25, viscosity: "5W-30" }, { engine: "1.6 HDi", litres: 3.75, viscosity: "5W-30" }] },
      { model: "Berlingo", ar: "برلينجو", engines: [{ engine: "1.6 HDi", litres: 3.75, viscosity: "5W-30" }] },
    ],
  },
];

export const brandNames = vehicleCatalog.map((b) => b.brand);

const norm = (s: string) => (s ?? "").trim().toLowerCase().replace(/\s+/g, " ");

export function findBrand(brand: string): BrandSpec | null {
  const n = norm(brand);
  if (!n) return null;
  return (
    vehicleCatalog.find((b) => norm(b.brand) === n || norm(b.ar) === n) ??
    vehicleCatalog.find((b) => norm(b.brand).includes(n) || n.includes(norm(b.brand)) || norm(b.ar).includes(n)) ??
    null
  );
}

export function modelsForBrand(brand: string): ModelSpec[] {
  return findBrand(brand)?.models ?? [];
}

export function findModel(brand: string, model: string): ModelSpec | null {
  const models = modelsForBrand(brand);
  const n = norm(model);
  if (!n || models.length === 0) return null;
  return (
    models.find((m) => norm(m.model) === n || norm(m.ar) === n) ??
    models.find((m) => norm(m.model).includes(n) || n.includes(norm(m.model)) || norm(m.ar).includes(n)) ??
    null
  );
}

export type OilSpec = { litres: number; viscosity: string; engine: string; model: string };

/** All engine options for a given brand+model (empty when unknown). */
export function oilSpecsFor(brand: string, model: string): OilSpec[] {
  const m = findModel(brand, model);
  if (!m) return [];
  return m.engines.map((e) => ({ litres: e.litres, viscosity: e.viscosity, engine: e.engine, model: m.model }));
}

/** Best single guess for oil capacity of a vehicle. */
export function defaultOilSpec(brand: string, model: string): OilSpec | null {
  return oilSpecsFor(brand, model)[0] ?? null;
}
