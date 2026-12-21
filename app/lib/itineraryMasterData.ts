export const MASTER_TYPES = ["LOCATION", "SIGHTSEEING", "TRANSPORT", "HOTEL"] as const;
export type MasterType = (typeof MASTER_TYPES)[number];

export const MASTER_SLUGS: Record<MasterType, string> = {
  LOCATION: "locations",
  SIGHTSEEING: "tourist-places",
  TRANSPORT: "vehicles",
  HOTEL: "hotels-hostels",
};

export function getMasterTypeBySlug(slug: string | null | undefined): MasterType | null {
  if (!slug) return null;
  const entry = (Object.entries(MASTER_SLUGS) as [MasterType, string][]).find(
    ([, value]) => value === slug
  );
  return entry ? entry[0] : null;
}

export function getMasterSlugByType(kind: MasterType): string {
  return MASTER_SLUGS[kind];
}

export const MASTER_LABELS: Record<MasterType, string> = {
  LOCATION: "Location",
  SIGHTSEEING: "Sightseeing",
  TRANSPORT: "Transport",
  HOTEL: "Hotel / Hostel",
};

export const HOTEL_CATEGORIES = [
  "2 Star / Budget",
  "3 Star",
  "4 Star",
  "5 Star / Luxury",
  "Resort / Villa",
  "Hostel / Dorm",
] as const;

export const BED_SHARING_OPTIONS = [
  "2 Bed Sharing",
  "3 Bed Sharing (2 + 1 Bed)",
  "3 Bed Sharing (2 + 1 Mattress)",
  "Custom",
] as const;

export type MasterEntry = {
  id: string;
  kind: MasterType;
  name: string;
  locationId: string | null;
  hotelCategory?: string | null;
  bedSharing?: string | null;
  location: { name: string } | null;
  description: string;
  seasonalPrice: number | null;
  offSeasonPrice: number | null;
};

export function masterEntryHasRates(kind: MasterType) {
  return kind === "TRANSPORT" || kind === "HOTEL";
}

export function formatMasterPrice(price: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(price);
}
