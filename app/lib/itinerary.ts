export const DEFAULT_WELCOME_MESSAGE =
  "We are pleased to welcome you as a valuable customer of Aspire Holidays. We hope your tour with us will be a memorable one.";

export const ITINERARY_STEPS = [
  { id: 1, slug: "customer", shortLabel: "1. Customer", title: "Customer", cardTitle: "Step 1: Customer Details" },
  { id: 2, slug: "trip-details", shortLabel: "2. Trip Details", title: "Trip Details", cardTitle: "Step 2: Trip Details" },
  { id: 3, slug: "day-wise-plan", shortLabel: "3. Day-wise Plan", title: "Day-wise Plan", cardTitle: "Step 3: Day-wise Plan" },
  { id: 4, slug: "tariff-pricing", shortLabel: "4. Tariff & Pricing", title: "Tariff & Pricing", cardTitle: "Step 4: Tariff & Pricing" },
  { id: 5, slug: "package-info", shortLabel: "5. Package Info & Terms", title: "Package Info & Terms", cardTitle: "Step 5: Package Info & Terms" },
  { id: 6, slug: "preview", shortLabel: "6. Preview", title: "Preview", cardTitle: "Step 6: Preview & Export" },
] as const;

export function getItineraryStepBySlug(slug: string | null | undefined) {
  if (!slug) return null;
  if (slug === "terms-cancellation") {
    return ITINERARY_STEPS.find((s) => s.id === 5) ?? null;
  }
  return ITINERARY_STEPS.find((s) => s.slug === slug) ?? null;
}

export function getItineraryStepSlug(stepId: number): string {
  return ITINERARY_STEPS.find((s) => s.id === stepId)?.slug ?? "customer";
}

export type ItineraryStatus = "DRAFT" | "FINAL";
export type ItineraryPageMode = "AUTO" | "COMPACT" | "DETAILED";

export const DAY_MEAL_PLANS = ["EP (Room Only)", "CP (Breakfast Only)", "MAP (Breakfast & Dinner)", "AP (All Meals)"] as const;

export interface DayActivityItem {
  name: string;
  adult_price: number;
  adults_count?: number;
  child_price: number;
  children_count?: number;
}

export function formatDayActivitySentence(
  act: DayActivityItem,
  currency = "INR",
): string {
  void currency;
  const name = act.name.trim();
  if (!name) return "";
  return `Enjoy ${name} activity as part of your scheduled sightseeing experience.`;
}

export type DayCruiseType = "DINNER_CRUISE" | "SUNSET_CRUISE" | "NO_CRUISE";

export interface DayCruiseItem {
  type: DayCruiseType;
  price?: number;
  adult_price?: number;
  adults_count?: number;
  child_price?: number;
  children_count?: number;
}

export function getDayCruiseTotal(
  cruise: DayCruiseItem | null | undefined,
  defaultAdults: number,
  defaultChildren: number,
): number {
  if (!cruise || cruise.type === "NO_CRUISE") return 0;
  if (cruise.adult_price !== undefined || cruise.child_price !== undefined) {
    const effAdults = Math.max(0, cruise.adults_count ?? defaultAdults);
    const effChildren = Math.max(0, cruise.children_count ?? defaultChildren);
    return (
      Math.max(0, Number(cruise.adult_price) || 0) * effAdults +
      Math.max(0, Number(cruise.child_price) || 0) * effChildren
    );
  }
  return Math.max(0, Number(cruise.price) || 0);
}

export function getDayCruiseSentence(cruise?: DayCruiseItem | null): string {
  if (!cruise || cruise.type === "NO_CRUISE") return "";
  const label = cruise.type === "SUNSET_CRUISE" ? "Sunset Cruise" : "Dinner Cruise";
  return `Enjoy ${label} as part of your scheduled sightseeing experience.`;
}

export interface ItineraryDay {
  title: string;
  notes: string;
  location?: string;
  master_location_id?: string;
  master_location_ids?: string[];
  sightseeing_format?: "paragraph" | "keypoints";
  intro?: string;
  closing?: string;
  meals?: string;
  meal_plan?: string;
  master_transport_rate?: number;
  master_vehicle_id?: string;
  hotel?: string;
  transport_note?: string;
  transport?: DayTransport;
  hotel_stay?: DayHotelStay;
  activities?: DayActivityItem[];
  cruise?: DayCruiseItem | null;
  images?: string[];
  image_layout?: "2x2" | "1x2" | "1x4";
}

export function isQuickBuilderSentence(line: string): boolean {
  const text = line.trim();
  return (
    /^Pickup from\b/i.test(text) ||
    /^Proceed from\b/i.test(text) ||
    /^Check out from\b/i.test(text)
  );
}

export function splitDayNotes(
  notes: string,
  sightseeingFormat?: "paragraph" | "keypoints",
): { paragraphs: string[]; points: string[] } {
  const lines = (notes || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const paragraphs: string[] = [];
  const points: string[] = [];
  const mergedParagraphParts: string[] = [];

  for (const line of lines) {
    const isExplicitBullet = /^[•*-]\s+/.test(line);
    const cleaned = line.replace(/^[•*-]\s+/, "").trim();
    if (!cleaned) continue;
    if (!isExplicitBullet && isQuickBuilderSentence(cleaned)) {
      if (mergedParagraphParts.length > 0) {
        paragraphs.push(mergedParagraphParts.join(" "));
        mergedParagraphParts.length = 0;
      }
      paragraphs.push(cleaned);
    } else if (!isExplicitBullet && sightseeingFormat === "paragraph") {
      mergedParagraphParts.push(cleaned);
    } else {
      points.push(cleaned);
    }
  }

  if (mergedParagraphParts.length > 0) {
    paragraphs.push(mergedParagraphParts.join(" "));
  }

  return { paragraphs, points };
}

export interface DayTransport {
  start: string;
  stops: string[];
  end: string;
  distance_km: number | null;
  sentence?: string;
}

export interface DayHotelAllocation {
  bed_sharing: string;
  custom_bed_label?: string;
  rooms: number;
}

export interface DayHotelStay {
  enabled: boolean;
  location: string;
  hotel_category?: string;
  season_type?: "seasonal" | "off-season";
  bed_sharing?: string;
  custom_bed_label?: string;
  extra_bed_price?: number;
  room_type: string;
  rooms: number;
  nights: number;
  nightly_rate: number;
  room_allocations?: DayHotelAllocation[];
  sentence?: string;
}

export function getDayHotelAllocations(stay: DayHotelStay): DayHotelAllocation[] {
  if (Array.isArray(stay.room_allocations) && stay.room_allocations.length > 0) {
    return stay.room_allocations.map((alloc) => ({
      bed_sharing: alloc.bed_sharing || "2 Bed Sharing",
      custom_bed_label: alloc.custom_bed_label,
      rooms: Math.max(1, Number(alloc.rooms) || 1),
    }));
  }
  return [
    {
      bed_sharing: stay.bed_sharing || stay.room_type || "2 Bed Sharing",
      custom_bed_label: stay.custom_bed_label,
      rooms: Math.max(1, Number(stay.rooms) || 1),
    },
  ];
}

export function getDayHotelStay(day: ItineraryDay): DayHotelStay {
  return day.hotel_stay ?? {
    enabled: Boolean(day.hotel?.trim()),
    location: "",
    room_type: "",
    rooms: 1,
    nights: 1,
    nightly_rate: 0,
  };
}

export function getDayTransportSentence(day: ItineraryDay): string {
  if (!day.transport) return day.transport_note ?? "";
  const { start, stops, end, distance_km, sentence } = day.transport;
  if (sentence !== undefined) return sentence;
  const places = stops.map((stop) => stop.trim()).filter(Boolean);
  const from = start.trim();
  const to = end.trim();
  const clauses = [
    from && `start the day in ${from}`,
    places.length > 0 && `visit ${new Intl.ListFormat("en-IN").format(places)}`,
    to && (places.length ? `end the day in ${to}` : `travel to ${to}`),
  ].filter((clause): clause is string => Boolean(clause));
  const route = clauses.length === 3 ? `${clauses[0]}, ${clauses[1]}, and ${clauses[2]}` : clauses.join(" and ");
  const distance = distance_km !== null && distance_km > 0 ? `Approximate travel distance: ${distance_km} km.` : "";
  return [route && `${route[0].toUpperCase()}${route.slice(1)}.`, distance].filter(Boolean).join(" ");
}

export function formatQuotationMoney(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency, maximumFractionDigits: 2, minimumFractionDigits: 0,
  }).format(amount);
}

export function calculateHotelSubtotal(stay: DayHotelStay) {
  if (!stay.enabled) return 0;
  const allocations = getDayHotelAllocations(stay);
  const totalRooms = allocations.reduce((sum, item) => sum + Math.max(0, item.rooms), 0);
  const roomTotal = totalRooms * Math.max(0, stay.nights) * Math.max(0, stay.nightly_rate);
  const extraBedTotal = Math.max(0, Number(stay.extra_bed_price) || 0) * Math.max(1, stay.nights);
  return Math.round((roomTotal + extraBedTotal) * 100) / 100;
}

export function getDayHotelSentence(day: ItineraryDay): string {
  const stay = getDayHotelStay(day);
  if (!stay.enabled) return "";
  if (stay.sentence !== undefined) return stay.sentence;
  const name = day.hotel?.trim();
  const duration = `for ${stay.nights} ${stay.nights === 1 ? "night" : "nights"}`;
  const location = stay.location.trim() ? ` in ${stay.location.trim()}` : "";
  const details = `Stay at ${name || "the hotel"}${location}`;
  if (!day.hotel_stay) return name ? `${details}.` : "";
  return `${details} ${duration}.`;
}

export interface ItineraryCustomerDetails {
  phone: string;
  whatsapp: string;
  email: string;
  customer_location: string;
  lead_number: string;
}

export interface ItineraryTripDetails {
  destination_type: string;
  departure_city: string;
  end_date: string;
  nights: number | null;
  days_count: number | null;
  adults: number;
  children: number;
  child_ages: number[];
  group_type: string;
  hotel_category: string;
  meal_plan: string;
}

export function getTourDuration(start: string, end: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return null;
  const nights = (Date.parse(end) - Date.parse(start)) / 86_400_000;
  return Number.isInteger(nights) && nights >= 0 ? { nights, days_count: nights + 1 } : null;
}

export function withTourDuration(form: ItineraryFormState): ItineraryFormState {
  const duration = getTourDuration(form.travel_date, form.trip_details.end_date);
  return duration
    ? { ...form, trip_details: { ...form.trip_details, ...duration } }
    : { ...form, trip_details: { ...form.trip_details, nights: null, days_count: null } };
}

export interface FleetVehicleRate {
  id: string;
  name: string;
  seatsLabel: string;
  defaultAc: "AC" | "Non-AC";
  dayRentUpTo400: number;
  perKmUpTo400: number;
  flatPerKmAbove400: number | null;
  driverPayAbove400: number | null;
  keralaPermit: number | null;
  karnatakaPermit: number | null;
}

export const FLEET_RATE_GUIDE: readonly FleetVehicleRate[] = [
  {
    id: "dzire",
    name: "Dzire",
    seatsLabel: "5 seats — 4 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 1800,
    perKmUpTo400: 10,
    flatPerKmAbove400: 13,
    driverPayAbove400: 500,
    keralaPermit: 700,
    karnatakaPermit: 1500,
  },
  {
    id: "ertiga",
    name: "Ertiga",
    seatsLabel: "7 seats — 6 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 2200,
    perKmUpTo400: 13,
    flatPerKmAbove400: 16,
    driverPayAbove400: 500,
    keralaPermit: 700,
    karnatakaPermit: 1500,
  },
  {
    id: "innova",
    name: "Innova",
    seatsLabel: "7 seats — 6 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 2500,
    perKmUpTo400: 14,
    flatPerKmAbove400: 18,
    driverPayAbove400: 500,
    keralaPermit: 700,
    karnatakaPermit: 1500,
  },
  {
    id: "innova-crysta",
    name: "Innova Crysta",
    seatsLabel: "7 seats — 6 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 3000,
    perKmUpTo400: 15,
    flatPerKmAbove400: 20,
    driverPayAbove400: 500,
    keralaPermit: 700,
    karnatakaPermit: 1500,
  },
  {
    id: "tempo-traveller-14-non-ac",
    name: "Tempo Traveller 14 Non-AC",
    seatsLabel: "14 seats — 13 + 1 seater",
    defaultAc: "Non-AC",
    dayRentUpTo400: 3200,
    perKmUpTo400: 17,
    flatPerKmAbove400: 22,
    driverPayAbove400: 500,
    keralaPermit: 1000,
    karnatakaPermit: 4500,
  },
  {
    id: "tempo-traveller-14-ac",
    name: "Tempo Traveller 14 AC",
    seatsLabel: "14 seats — 13 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 3500,
    perKmUpTo400: 20,
    flatPerKmAbove400: 25,
    driverPayAbove400: 500,
    keralaPermit: 1000,
    karnatakaPermit: 4500,
  },
  {
    id: "coach-van",
    name: "Coach Van",
    seatsLabel: "21 seats — 20 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 4200,
    perKmUpTo400: 22,
    flatPerKmAbove400: 28,
    driverPayAbove400: 600,
    keralaPermit: 3000,
    karnatakaPermit: 7500,
  },
  {
    id: "18-seater-ac",
    name: "18 Seater AC",
    seatsLabel: "18 seats — 17 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 4200,
    perKmUpTo400: 22,
    flatPerKmAbove400: 28,
    driverPayAbove400: 500,
    keralaPermit: 2000,
    karnatakaPermit: 6000,
  },
  {
    id: "18-seater-non-ac",
    name: "18 Seater Non-AC",
    seatsLabel: "18 seats — 17 + 1 seater",
    defaultAc: "Non-AC",
    dayRentUpTo400: 4000,
    perKmUpTo400: 20,
    flatPerKmAbove400: 26,
    driverPayAbove400: 500,
    keralaPermit: 2000,
    karnatakaPermit: 6000,
  },
  {
    id: "urbania-ac",
    name: "Urbania AC",
    seatsLabel: "17 seats — 16 + 1 seater",
    defaultAc: "AC",
    dayRentUpTo400: 7000,
    perKmUpTo400: 30,
    flatPerKmAbove400: null,
    driverPayAbove400: null,
    keralaPermit: null,
    karnatakaPermit: null,
  },
] as const;

export const INTERSTATE_PERMIT_GUIDE = [
  { vehicle: "Dzire", kerala: 700, karnataka: 1500 },
  { vehicle: "Ertiga", kerala: 700, karnataka: 1500 },
  { vehicle: "Innova", kerala: 700, karnataka: 1500 },
  { vehicle: "Innova Crysta", kerala: 700, karnataka: 1500 },
  { vehicle: "Tempo Traveller", kerala: 1000, karnataka: 4500 },
  { vehicle: "Coach Van", kerala: 3000, karnataka: 7500 },
  { vehicle: "18 Seater", kerala: 2000, karnataka: 6000 },
] as const;

export function getDayMasterTransportRate(day: ItineraryDay) {
  if (day.master_transport_rate !== undefined) return day.master_transport_rate;
  const vehicle = FLEET_RATE_GUIDE.find((rate) => rate.id === day.master_vehicle_id);
  const distance = day.transport?.distance_km;
  if (!vehicle || distance == null || distance < 0) return undefined;
  return calculateFleetTransportFare({ vehicleName: vehicle.name, totalKm: distance, days: 1 }).totalFare;
}

export type InterstatePermitSelection = "NONE" | "KERALA" | "KARNATAKA" | "BOTH";

export interface CustomVehicleRates {
  dayRentUpTo400: number;
  perKmUpTo400: number;
  flatPerKmAbove400: number | null;
  driverPayAbove400: number | null;
}

export interface ItineraryTransportDetails {
  mode: string;
  pickup_location: string;
  dropoff_location: string;
  vehicle_type: string;
  ac_type: "AC" | "Non-AC";
  estimated_km: number;
  transport_days: number;
  interstate_permit: InterstatePermitSelection;
  kerala_permit: boolean;
  karnataka_permit: boolean;
  manual_permit_amount: number;
  include_expenses_in_total: boolean;
  toll_count: number;
  price_per_toll: number;
  parking_amount: number;
  other_expenses: number;
  custom_rates?: CustomVehicleRates | null;
  estimated_transport_cost: number;
  flight_details: string;
  notes: string;
}

export function calculateFleetTransportFare(params: {
  vehicleName: string;
  totalKm: number;
  days: number;
  keralaPermit?: boolean;
  karnatakaPermit?: boolean;
  manualPermitAmount?: number;
  includeExpenses?: boolean;
  tollCount?: number;
  pricePerToll?: number;
  parkingAmount?: number;
  otherExpenses?: number;
  customRates?: CustomVehicleRates | null;
  permit?: InterstatePermitSelection;
}): {
  vehicle: FleetVehicleRate | null;
  slab: "UP_TO_400" | "ABOVE_400" | "CUSTOM";
  baseFare: number;
  permitFee: number;
  expensesTotal: number;
  totalFare: number;
  breakdownText: string;
} {
  const vehicle =
    FLEET_RATE_GUIDE.find(
      (v) => v.name.toLowerCase() === params.vehicleName.trim().toLowerCase()
    ) ?? null;

  const days = Math.max(0, Number(params.days) || 0);
  const totalKm = Math.max(0, Number(params.totalKm) || 0);

  if (!vehicle) {
    return {
      vehicle: null,
      slab: "CUSTOM",
      baseFare: 0,
      permitFee: 0,
      expensesTotal: 0,
      totalFare: 0,
      breakdownText: "Select a vehicle to calculate the fare.",
    };
  }

  const dayRent = params.customRates?.dayRentUpTo400 ?? vehicle.dayRentUpTo400;
  const perKm = params.customRates?.perKmUpTo400 ?? vehicle.perKmUpTo400;
  const flatPerKm = params.customRates ? params.customRates.flatPerKmAbove400 : vehicle.flatPerKmAbove400;
  const driverPay = params.customRates ? params.customRates.driverPayAbove400 : vehicle.driverPayAbove400;

  if (days <= 0) {
    return {
      vehicle,
      slab: "UP_TO_400",
      baseFare: 0,
      permitFee: 0,
      expensesTotal: 0,
      totalFare: 0,
      breakdownText: "Enter trip dates or transport days to calculate the fare.",
    };
  }

  const avgKmPerDay = totalKm / days;
  const isAbove400 = avgKmPerDay > 400 && flatPerKm !== null && driverPay !== null;

  let baseFare = 0;
  let breakdownText = "";
  let slab: "UP_TO_400" | "ABOVE_400" = "UP_TO_400";

  if (isAbove400 && flatPerKm !== null && driverPay !== null) {
    slab = "ABOVE_400";
    const kmCharge = totalKm * flatPerKm;
    const driverCharge = days * driverPay;
    baseFare = kmCharge + driverCharge;
    breakdownText = `Above 400 km/day (${Math.round(avgKmPerDay)} km/day avg): ${totalKm} km × ₹${flatPerKm}/km + ${days} day(s) × ₹${driverPay} driver pay`;
  } else {
    slab = "UP_TO_400";
    const rentCharge = days * dayRent;
    const kmCharge = totalKm * perKm;
    baseFare = rentCharge + kmCharge;
    const urbaniaNote =
      avgKmPerDay > 400 && flatPerKm === null
        ? " (Urbania continues on Day Rent + Per KM)"
        : "";
    breakdownText = `Up to 400 km/day${urbaniaNote}: ${days} day(s) × ₹${dayRent.toLocaleString("en-IN")} + ${totalKm} km × ₹${perKm}/km`;
  }

  const useKerala = params.keralaPermit ?? (params.permit === "KERALA" || params.permit === "BOTH");
  const useKarnataka = params.karnatakaPermit ?? (params.permit === "KARNATAKA" || params.permit === "BOTH");

  let permitFee = 0;
  if (useKerala) permitFee += vehicle.keralaPermit ?? 0;
  if (useKarnataka) permitFee += vehicle.karnatakaPermit ?? 0;
  permitFee += Math.max(0, Number(params.manualPermitAmount) || 0);

  const tollTotal = Math.max(0, Number(params.tollCount) || 0) * Math.max(0, Number(params.pricePerToll) || 0);
  const parking = Math.max(0, Number(params.parkingAmount) || 0);
  const other = Math.max(0, Number(params.otherExpenses) || 0);
  const expensesTotal = params.includeExpenses ? tollTotal + parking + other : 0;

  return {
    vehicle,
    slab,
    baseFare,
    permitFee,
    expensesTotal,
    totalFare: Math.round(baseFare + permitFee + expensesTotal),
    breakdownText,
  };
}

export interface ItineraryActivityItem {
  name: string;
  price: number;
}

export interface ItineraryBankDetails {
  beneficiary_name: string;
  bank_name: string;
  account_no: string;
  ifsc_code: string;
  currency: string;
  branch_address: string;
}

export const DEFAULT_BANK_DETAILS: ItineraryBankDetails = {
  beneficiary_name: "ASPIRE TOURISM INDIA PVT. LTD.",
  bank_name: "IDFC FIRST Bank",
  account_no: "10281610523",
  ifsc_code: "IDFB0080536",
  currency: "INR",
  branch_address: "Avinashi Road, Coimbatore, Tamil Nadu 641018.",
};

export function getItineraryBankDetails(form: ItineraryFormState): ItineraryBankDetails {
  const b = form.pricing_details.bank_details;
  return {
    beneficiary_name: b?.beneficiary_name ?? DEFAULT_BANK_DETAILS.beneficiary_name,
    bank_name: b?.bank_name ?? DEFAULT_BANK_DETAILS.bank_name,
    account_no: b?.account_no ?? DEFAULT_BANK_DETAILS.account_no,
    ifsc_code: b?.ifsc_code ?? DEFAULT_BANK_DETAILS.ifsc_code,
    currency: b?.currency ?? DEFAULT_BANK_DETAILS.currency,
    branch_address: b?.branch_address ?? DEFAULT_BANK_DETAILS.branch_address,
  };
}

export interface ItineraryPricingDetails {
  currency: string;
  per_adult_cost: number;
  per_child_cost: number;
  extra_bed_cost: number;
  transport_charge?: number;
  activities?: ItineraryActivityItem[];
  profit?: number;
  payment_option?: string;
  bank_details?: Partial<ItineraryBankDetails>;
  tax_percent: number;
  discount: number;
  manual_total_override: number | null;
  total_cost: number;
  advance_amount: number;
  payment_notes: string;
}

export type CoverTextColor =
  | "light"
  | "dark"
  | "red"
  | "blue"
  | "yellow"
  | "green"
  | "orange"
  | "purple";

export const COVER_TEXT_COLORS: {
  id: CoverTextColor;
  label: string;
  hex: string;
}[] = [
  { id: "light", label: "White", hex: "#ffffff" },
  { id: "dark", label: "Dark Navy", hex: "#081F3A" },
  { id: "red", label: "Red", hex: "#dc2626" },
  { id: "blue", label: "Blue", hex: "#2563eb" },
  { id: "yellow", label: "Yellow", hex: "#facc15" },
  { id: "green", label: "Green", hex: "#16a34a" },
  { id: "orange", label: "Orange", hex: "#f97316" },
  { id: "purple", label: "Purple", hex: "#7c3aed" },
];

export function getCoverTextHex(theme?: string | null): string {
  const found = COVER_TEXT_COLORS.find((c) => c.id === theme);
  return found ? found.hex : "#ffffff";
}

export interface ItineraryPackageInfo {
  cover_image?: string;
  cover_text_theme?: CoverTextColor;
  show_feedback_page?: boolean;
  highlights: string;
  inclusions: string[];
  exclusions: string[];
  special_notes: string;
}

export interface ItineraryTermsInfo {
  terms_conditions: string;
  cancellation_policy: string;
  booking_policy: string;
}

export interface ItineraryFormState {
  id: string | null;
  lead_id: string | null;
  advisor_id: string | null;
  status: ItineraryStatus;
  page_mode: ItineraryPageMode;
  title: string;
  customer_name: string;
  destination: string;
  travel_date: string;
  welcome_message: string;
  customer_details: ItineraryCustomerDetails;
  trip_details: ItineraryTripDetails;
  transport_details: ItineraryTransportDetails;
  days: ItineraryDay[];
  pricing_details: ItineraryPricingDetails;
  package_info: ItineraryPackageInfo;
  terms_info: ItineraryTermsInfo;
}

export interface LeadOptionForItinerary {
  id: string;
  lead_number: string;
  customer_name: string;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  customer_location?: string | null;
  destination?: string | null;
  destination_type?: string | null;
  departure_city?: string | null;
  travel_date?: string | null;
  hotel_category?: string | null;
  hotel_preference?: string | null;
  season_type?: string | null;
  vehicle_preference?: string | null;
  pickup_location?: string | null;
  drop_location?: string | null;
  adults?: number | null;
  children?: number | null;
  child_ages?: unknown;
  group_type?: string | null;
  employee_id?: string | null;
  created_at?: Date | string;
  lead_source?: string | null;
  priority?: string | null;
  branch?: { branch_name: string } | null;
  team_leader?: { name: string } | null;
  employee?: { name: string } | null;
  remarks?: { id: string; remark: string }[];
}

export interface AdvisorOption {
  id: string;
  name: string;
  employee_id?: string;
  role?: string;
}

export const DEFAULT_INCLUSIONS: string[] = [
  "Accommodation in selected hotel category on twin/double sharing basis",
  "Daily breakfast as per hotel meal plan",
  "All transfers & sightseeing by private vehicle as per itinerary",
  "Driver allowance, toll taxes, parking & state permit charges",
];

export const DEFAULT_EXCLUSIONS: string[] = [
  "Airfare / Train tickets unless explicitly mentioned",
  "Personal expenses such as laundry, telephone, tips, and room service",
  "Entry fees to monuments, parks, camera fees, and optional activities",
  "Any expenses caused by natural calamities, flight delays, or unforeseen events",
];

export const DEFAULT_TERMS_CONDITIONS =
  "Tour Payment by Guest:\n" +
  "• The guest will have to make the 50% payment for confirming the services.\n" +
  "• The guest will have to make the full payment before tour departure.\n" +
  "• Any Hike in visa fee/VFS fees or increases in government tax are not under the company's control. Therefore, any such additional charges shall be paid by the guest.\n" +
  "Payments can be made by Cheque, Demand Draft, NEFT, RTGS or IMPS. Cheque/Demand Draft should be in favour of “ASPIRE TOURISM INDIA PVT. LTD.”";

export const DEFAULT_CANCELLATION_POLICY =
  "• If the guest decides to cancel the tour for any reason whatsoever, then she/he shall give a written application to the company within a specified time limit along with the original receipt issued by the Company. Such cancellation will attract the cancellation charges stated hereunder.\n" +
  "• Cancellation charges will be calculated on Gross Tour cost and the cancellation charges shall depend on the date of departure & the date of cancellation.";

export const DEFAULT_BOOKING_POLICY =
  "Payments can be made by Cheque, Demand Draft, NEFT, RTGS or IMPS. Cheque/Demand Draft should be in favour of “ASPIRE TOURISM INDIA PVT. LTD.”";

export function getQuotationPricing(form: ItineraryFormState) {
  const { pricing_details: pricing, trip_details: trip, transport_details: transportDetails, days } = form;
  const dayTransportTotal = Math.round(
    days.reduce((sum, day) => sum + Math.max(0, getDayMasterTransportRate(day) ?? 0), 0) * 100
  ) / 100;
  const transport = dayTransportTotal > 0
    ? dayTransportTotal
    : Math.max(0, pricing.transport_charge ?? transportDetails.estimated_transport_cost);
  const legacyTransportInAddOns = pricing.transport_charge === undefined &&
    dayTransportTotal === 0 && transport > 0 && pricing.extra_bed_cost === transport;
  const packageCharges = Math.max(0, trip.adults) * pricing.per_adult_cost +
    Math.max(0, trip.children) * pricing.per_child_cost + (legacyTransportInAddOns ? 0 : pricing.extra_bed_cost);
  const hotels = days.reduce(
    (total, day, idx) =>
      days.length > 1 && idx === days.length - 1
        ? total
        : total + calculateHotelSubtotal(getDayHotelStay(day)),
    0,
  );
  const pricingActivitiesTotal = (pricing.activities ?? []).reduce(
    (sum, item) => sum + Math.max(0, Number(item.price) || 0),
    0,
  );
  const adultsCount = Math.max(0, Number(trip.adults) || 0);
  const childrenCount = Math.max(0, Number(trip.children) || 0);
  const dayActivitiesTotal = days.reduce(
    (sum, day) =>
      sum +
      getDayCruiseTotal(day.cruise, adultsCount, childrenCount) +
      (day.activities ?? []).reduce(
        (daySum, act) => {
          const effAdults = Math.max(0, act.adults_count ?? adultsCount);
          const effChildren = Math.max(0, act.children_count ?? childrenCount);
          return (
            daySum +
            Math.max(0, Number(act.adult_price) || 0) * effAdults +
            Math.max(0, Number(act.child_price) || 0) * effChildren
          );
        },
        0,
      ),
    0,
  );
  const activitiesTotal = Math.round((pricingActivitiesTotal + dayActivitiesTotal) * 100) / 100;
  const profit = Math.round(Math.max(0, Number(pricing.profit) || 0) * 100) / 100;
  const gross = transport + hotels + packageCharges + activitiesTotal + profit;
  const discount = Math.min(gross, Math.max(0, pricing.discount));
  const subtotal = Math.round((gross - discount) * 100) / 100;
  const taxRate = Math.max(0, Math.min(100, pricing.tax_percent));
  const gst = Math.round(subtotal * taxRate) / 100;
  const itemized = pricing.transport_charge !== undefined ||
    dayTransportTotal > 0 ||
    days.some((day) => day.transport || day.hotel_stay?.enabled) ||
    activitiesTotal > 0 || profit > 0;
  const override = itemized ? null : pricing.manual_total_override;
  const total = override ?? Math.round((subtotal + gst) * 100) / 100;
  return { transport, hotels, dayTransportTotal, activitiesTotal, profit, packageCharges, discount, subtotal, taxRate, gst, total, override, itemized, legacyTransportInAddOns };
}

export function createEmptyItineraryState(
  lead?: LeadOptionForItinerary | null
): ItineraryFormState {
  const childAges = Array.isArray(lead?.child_ages)
    ? lead!.child_ages.map((a) => Number(a)).filter((n) => !Number.isNaN(n))
    : [];

  const dest = lead?.destination?.trim() || "";
  const adults = typeof lead?.adults === "number" && lead.adults > 0 ? lead.adults : 2;
  const children = typeof lead?.children === "number" && lead.children >= 0 ? lead.children : 0;

  return {
    id: null,
    lead_id: lead?.id ?? null,
    advisor_id: lead?.employee_id ?? null,
    status: "DRAFT",
    page_mode: "AUTO",
    title: dest ? `${dest} Tour Package` : "",
    customer_name: lead?.customer_name ?? "",
    destination: dest,
    travel_date: lead?.travel_date ?? "",
    welcome_message: DEFAULT_WELCOME_MESSAGE,
    customer_details: {
      phone: lead?.phone ?? "",
      whatsapp: lead?.whatsapp ?? "",
      email: lead?.email ?? "",
      customer_location: lead?.customer_location ?? "",
      lead_number: lead?.lead_number ?? "",
    },
    trip_details: {
      destination_type: lead?.destination_type ?? "",
      departure_city: lead?.departure_city ?? "",
      end_date: "",
      nights: null,
      days_count: null,
      adults,
      children,
      child_ages: childAges,
      group_type: lead?.group_type ?? "",
      hotel_category: "3 Star",
      meal_plan: "",
    },
    transport_details: {
      mode: "Private Cab",
      pickup_location: lead?.pickup_location?.trim() || lead?.departure_city || "",
      dropoff_location: lead?.drop_location?.trim() || dest,
      vehicle_type: lead?.vehicle_preference?.trim() || "",
      ac_type: "AC",
      estimated_km: 0,
      transport_days: 4,
      interstate_permit: "NONE",
      kerala_permit: false,
      karnataka_permit: false,
      manual_permit_amount: 0,
      include_expenses_in_total: false,
      toll_count: 0,
      price_per_toll: 0,
      parking_amount: 0,
      other_expenses: 0,
      custom_rates: null,
      estimated_transport_cost: 0,
      flight_details: "",
      notes: "",
    },
    days: [
      {
        title: dest ? `Arrival in ${dest}` : "Day 1: Arrival & Check-in",
        notes: "",
        hotel: lead?.hotel_preference?.trim() || "",
        hotel_stay: lead?.hotel_preference?.trim() || lead?.hotel_category?.trim()
          ? {
              enabled: Boolean(lead?.hotel_preference?.trim()),
              location: dest,
              hotel_category: lead?.hotel_category?.trim() || undefined,
              season_type:
                lead?.season_type === "off-season" || lead?.season_type === "seasonal"
                  ? lead.season_type
                  : undefined,
              bed_sharing: "2 Bed Sharing",
              room_type: "2 Bed Sharing",
              rooms: 1,
              nights: 1,
              nightly_rate: 0,
            }
          : undefined,
        transport_note: lead?.vehicle_preference?.trim() || "",
      },
    ],
    pricing_details: {
      currency: "INR",
      per_adult_cost: 0,
      per_child_cost: 0,
      extra_bed_cost: 0,
      tax_percent: 5,
      discount: 0,
      manual_total_override: null,
      total_cost: 0,
      advance_amount: 0,
      payment_notes: "",
      bank_details: { ...DEFAULT_BANK_DETAILS },
    },
    package_info: {
      cover_image: "/images/cover-goa-hd.jpg",
      cover_text_theme: "light",
      show_feedback_page: false,
      highlights: "",
      inclusions: [...DEFAULT_INCLUSIONS],
      exclusions: [...DEFAULT_EXCLUSIONS],
      special_notes: "",
    },
    terms_info: {
      terms_conditions: DEFAULT_TERMS_CONDITIONS,
      cancellation_policy: DEFAULT_CANCELLATION_POLICY,
      booking_policy: DEFAULT_BOOKING_POLICY,
    },
  };
}

export function hydrateItineraryState(
  raw: Record<string, unknown>,
  lead?: LeadOptionForItinerary | null
): ItineraryFormState {
  const base = createEmptyItineraryState(lead);
  const cust = (raw.customer_details as Partial<ItineraryCustomerDetails>) || {};
  const trip = (raw.trip_details as Partial<ItineraryTripDetails>) || {};
  const trans = (raw.transport_details as Partial<ItineraryTransportDetails>) || {};
  const price = (raw.pricing_details as Partial<ItineraryPricingDetails>) || {};
  const pkg = (raw.package_info as Partial<ItineraryPackageInfo>) || {};
  const terms = (raw.terms_info as Partial<ItineraryTermsInfo>) || {};
  const rawDays = Array.isArray(raw.days) && raw.days.length ? (raw.days as ItineraryDay[]) : base.days;

  return withTourDuration({
    ...base,
    id: typeof raw.id === "string" ? raw.id : null,
    lead_id: typeof raw.lead_id === "string" ? raw.lead_id : base.lead_id,
    advisor_id: typeof raw.advisor_id === "string" ? raw.advisor_id : base.advisor_id,
    status: raw.status === "FINAL" ? "FINAL" : "DRAFT",
    page_mode:
      raw.page_mode === "COMPACT" || raw.page_mode === "DETAILED"
        ? raw.page_mode
        : "AUTO",
    title: typeof raw.title === "string" ? raw.title : base.title,
    customer_name: typeof raw.customer_name === "string" ? raw.customer_name : base.customer_name,
    destination: typeof raw.destination === "string" ? raw.destination : base.destination,
    travel_date: typeof raw.travel_date === "string" ? raw.travel_date : base.travel_date,
    welcome_message:
      typeof raw.welcome_message === "string" && raw.welcome_message.trim()
        ? raw.welcome_message
        : base.welcome_message,
    customer_details: { ...base.customer_details, ...cust },
    trip_details: { ...base.trip_details, ...trip, meal_plan: "" },
    transport_details: { ...base.transport_details, ...trans },
    days: rawDays.map((d) => ({
      title: d.title ?? "",
      notes: d.notes ?? "",
      location: d.location ?? "",
      master_location_id: d.master_location_id,
      intro: d.intro ?? "",
      closing: d.closing ?? "",
      meals: d.meals ?? "",
      meal_plan: d.meal_plan ?? trip.meal_plan ?? "",
      master_transport_rate: d.master_transport_rate,
      master_vehicle_id: d.master_vehicle_id,
      hotel: d.hotel ?? "",
      transport_note: d.transport_note ?? "",
      transport: d.transport,
      hotel_stay: d.hotel_stay,
    })),
    pricing_details: { ...base.pricing_details, ...price },
    package_info: {
      cover_image: pkg.cover_image ?? base.package_info.cover_image,
      cover_text_theme: pkg.cover_text_theme ?? base.package_info.cover_text_theme,
      highlights: pkg.highlights ?? base.package_info.highlights,
      inclusions: Array.isArray(pkg.inclusions) ? pkg.inclusions : base.package_info.inclusions,
      exclusions: Array.isArray(pkg.exclusions) ? pkg.exclusions : base.package_info.exclusions,
      special_notes: pkg.special_notes ?? base.package_info.special_notes,
    },
    terms_info: { ...base.terms_info, ...terms },
  });
}
