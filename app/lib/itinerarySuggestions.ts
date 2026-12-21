import type { ItineraryDay } from "./itinerary";

export const HOTEL_SUGGESTIONS = [
  { name: "Savoy, Ooty – IHCL SeleQtions", city: "Ooty" },
  { name: "Gateway Coonoor", city: "Coonoor" },
  { name: "Welcomhotel by ITC Hotels, Race Course, Coimbatore", city: "Coimbatore" },
  { name: "The Promenade", city: "Puducherry" },
  { name: "ITC Rajputana, a Luxury Collection Hotel, Jaipur", city: "Jaipur" },
  { name: "Storii by ITC Hotels, Jaisalmer", city: "Jaisalmer" },
];

export const SIGHTSEEING = {
  Jaipur: ["Amber Fort", "Jal Mahal photo stop", "City Palace", "Jantar Mantar", "Hawa Mahal"],
  Jaisalmer: ["Jaisalmer Fort", "Patwon Ki Haveli", "Gadisar Lake", "Sam Sand Dunes"],
  Ooty: ["Government Botanical Garden", "Ooty Lake", "Doddabetta Peak", "Pykara Lake"],
  Coonoor: ["Sim’s Park", "Nilgiri Mountain Railway"],
  Mahabalipuram: ["Shore Temple", "Pancha Rathas"],
  Puducherry: ["French Quarter", "Promenade Beach", "Manakula Vinayagar Temple"],
};

type DayTemplate = Pick<ItineraryDay, "title" | "location" | "intro" | "closing" | "transport"> & {
  id: string;
  activities: readonly string[];
};

export const DAY_TEMPLATES: readonly DayTemplate[] = [
  {
    id: "jaipur-arrival",
    title: "Jaipur Airport / Railway Station to Hotel",
    location: "Jaipur",
    activities: ["Meet your driver at Jaipur Airport or Railway Station.", "Transfer to the hotel and check in.", "Spend the evening at leisure."],
    closing: "Return to the hotel for the night.",
  },
  {
    id: "jaipur-sightseeing",
    title: "Jaipur Local Sightseeing",
    location: "Jaipur",
    intro: "After breakfast, set out for a day of sightseeing in Jaipur.",
    activities: ["Visit Amber Fort.", "Stop at Jal Mahal for photos.", "Visit City Palace and Jantar Mantar.", "Pause for photos at Hawa Mahal."],
    closing: "Return to the hotel after sightseeing.",
  },
  {
    id: "jaipur-jaisalmer",
    title: "Jaipur to Jaisalmer",
    location: "Jaipur → Jaisalmer",
    transport: { start: "Jaipur", stops: [], end: "Jaisalmer", distance_km: null },
    activities: ["Check out after breakfast.", "Take a refreshment stop along the way.", "Check in at the hotel on arrival."],
  },
  {
    id: "jaisalmer-sightseeing",
    title: "Jaisalmer Local Sightseeing",
    location: "Jaisalmer",
    intro: "After breakfast, explore the city and its surroundings.",
    activities: SIGHTSEEING.Jaisalmer.map((place) => `Visit ${place}.`),
  },
  {
    id: "coimbatore-ooty",
    title: "Coimbatore to Ooty",
    location: "Coimbatore → Ooty",
    transport: { start: "Coimbatore", stops: [], end: "Ooty", distance_km: null },
    activities: ["Meet your driver at Coimbatore Airport or Railway Station.", "Check in on arrival in Ooty.", "Spend the rest of the day at leisure."],
  },
  {
    id: "ooty-sightseeing",
    title: "Ooty Local Sightseeing",
    location: "Ooty",
    intro: "After breakfast, head out to explore Ooty.",
    activities: ["Walk through the Government Botanical Garden.", "Visit Doddabetta Peak.", "Spend the afternoon at Ooty Lake."],
    closing: "Return to the hotel in the evening.",
  },
  {
    id: "coonoor-sightseeing",
    title: "Coonoor Local Sightseeing",
    location: "Coonoor",
    activities: ["Walk through Sim’s Park.", "Allow time for a Nilgiri Mountain Railway ride if tickets are available."],
  },
  {
    id: "puducherry-transfer",
    title: "Chennai to Puducherry via Mahabalipuram",
    location: "Chennai → Mahabalipuram → Puducherry",
    transport: { start: "Chennai", stops: ["Mahabalipuram"], end: "Puducherry", distance_km: null },
    activities: ["Stop at the Shore Temple and Pancha Rathas.", "Check in at the hotel in Puducherry.", "Take an evening walk along Promenade Beach."],
  },
  {
    id: "puducherry-sightseeing",
    title: "Puducherry Local Sightseeing",
    location: "Puducherry",
    activities: ["Walk through the French Quarter.", "Visit Manakula Vinayagar Temple.", "Spend the evening at Promenade Beach."],
  },
];

export function appendDayActivities(notes: string, activities: readonly string[]) {
  const normalize = (line: string) => line.trim().replace(/^[•*-]\s+/, "").replace(/\.$/, "").toLowerCase();
  const existing = new Set(notes.split(/\r?\n/).map(normalize));
  const additions = activities.filter((activity) => !existing.has(normalize(activity)));
  return additions.length ? [notes.trimEnd(), ...additions].filter(Boolean).join("\n") : notes;
}

export function applyDayTemplate(day: ItineraryDay, template: DayTemplate): Partial<ItineraryDay> {
  return {
    title: template.title,
    location: template.location,
    master_location_id: undefined,
    intro: day.intro || template.intro,
    closing: day.closing || template.closing,
    notes: appendDayActivities(day.notes, template.activities),
    transport: day.transport ?? (day.transport_note?.trim() ? undefined : template.transport),
  };
}
