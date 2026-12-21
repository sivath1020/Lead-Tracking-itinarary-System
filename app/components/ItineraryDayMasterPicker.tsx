"use client";

import { useState } from "react";
import { FLEET_RATE_GUIDE, getDayHotelStay, type FleetVehicleRate, type ItineraryDay } from "@/app/lib/itinerary";
import { appendDayActivities } from "@/app/lib/itinerarySuggestions";
import { MASTER_TYPES, MASTER_LABELS, masterEntryHasRates, formatMasterPrice, type MasterEntry, type MasterType } from "@/app/lib/itineraryMasterData";

export default function ItineraryDayMasterPicker({ entries, day, update, inputClass, canApplyRates }: {
  entries: MasterEntry[];
  day: ItineraryDay;
  update: (patch: Partial<ItineraryDay>) => void;
  inputClass: string;
  canApplyRates: boolean;
}) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<MasterType | "">("");
  const [location, setLocation] = useState("");
  const [season, setSeason] = useState<"seasonal" | "off-season">("off-season");
  const term = query.trim().toLowerCase();
  const matches = entries.filter((entry) =>
    (!kind || entry.kind === kind) &&
    (!location || entry.locationId === location || entry.id === location) &&
    (!term || [entry.name, entry.location?.name, entry.description, MASTER_LABELS[entry.kind]]
      .some((value) => value?.toLowerCase().includes(term)))
  );

  const vehicles = !kind || kind === "TRANSPORT"
    ? FLEET_RATE_GUIDE.filter((vehicle) => (vehicle.name + " " + vehicle.seatsLabel + " transport vehicle").toLowerCase().includes(term))
    : [];

  function addVehicle(vehicle: FleetVehicleRate) {
    const previous = FLEET_RATE_GUIDE.find((rate) => rate.id === day.master_vehicle_id);
    const notes = previous
      ? day.notes.split(/\r?\n/).filter((line) => line.trim() !== "Travel by " + previous.name + ".").join("\n")
      : day.notes;
    update({
      notes: appendDayActivities(notes, ["Travel by " + vehicle.name + "."]),
      master_vehicle_id: vehicle.id,
      master_transport_rate: undefined,
    });
  }

  function add(entry: MasterEntry) {
    const place = entry.location?.name ?? "";
    const fallback = {
      LOCATION: "Explore " + entry.name + ".",
      SIGHTSEEING: "Visit " + entry.name + ".",
      TRANSPORT: "Travel by " + entry.name + ".",
      HOTEL: "Check in at " + entry.name + ".",
    };
    const notes = appendDayActivities(day.notes, (entry.description || fallback[entry.kind]).split(/\r?\n/).map((line) => line.trim()).filter(Boolean));
    const rate = season === "seasonal" ? entry.seasonalPrice : entry.offSeasonPrice;
    if (entry.kind === "LOCATION") {
      update({ location: entry.name, notes, master_location_id: undefined });
    } else if (entry.kind === "HOTEL" && canApplyRates && rate !== null) {
      update({ notes, hotel: entry.name, hotel_stay: { ...getDayHotelStay(day), enabled: true, location: place, nightly_rate: rate, sentence: undefined } });
    } else if (entry.kind === "TRANSPORT" && canApplyRates && rate !== null) {
      update({ notes, master_transport_rate: rate, master_vehicle_id: undefined });
    } else {
      update({ notes });
    }
  }

  return (
    <details className="rounded-lg border border-slate-200 bg-slate-50 p-3 md:col-span-3">
      <summary className="cursor-pointer text-sm font-semibold text-[#23528e]">Search Master Data</summary>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <input aria-label="Search master entries" className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a place, hotel, or vehicle" />
        <select aria-label="Filter by category" className={inputClass} value={kind} onChange={(event) => setKind(event.target.value as MasterType | "")}>
          <option value="">All categories</option>
          {MASTER_TYPES.map((type) => <option key={type} value={type}>{MASTER_LABELS[type]}</option>)}
        </select>
        <select aria-label="Filter by location" className={inputClass} value={location} onChange={(event) => setLocation(event.target.value)}>
          <option value="">All locations</option>
          {entries.filter((entry) => entry.kind === "LOCATION").map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
        <select aria-label="Price season" className={inputClass} value={season} onChange={(event) => setSeason(event.target.value === "seasonal" ? "seasonal" : "off-season")}>
          <option value="off-season">Off-season prices</option>
          <option value="seasonal">Seasonal prices</option>
        </select>
      </div>
      {!canApplyRates && <p className="mt-2 text-xs text-slate-600">Set the quote currency to INR to apply rates. You can still add activity text.</p>}
      <ul className="mt-2 max-h-56 divide-y divide-slate-200 overflow-auto">
        {vehicles.map((vehicle) => (
          <li key={vehicle.id} className="flex items-center justify-between gap-2 py-2">
            <div className="min-w-0 break-words text-sm">
              <p className="font-semibold">{vehicle.name}</p>
              <p className="text-xs text-slate-600">{vehicle.seatsLabel} · {formatMasterPrice(vehicle.dayRentUpTo400)} per day + {formatMasterPrice(vehicle.perKmUpTo400)}/km</p>
              {vehicle.flatPerKmAbove400 !== null && vehicle.driverPayAbove400 !== null && (
                <p className="text-xs text-slate-600">Above 400 km/day: {formatMasterPrice(vehicle.flatPerKmAbove400)}/km + {formatMasterPrice(vehicle.driverPayAbove400)} driver pay</p>
              )}
              {vehicle.keralaPermit !== null && vehicle.karnatakaPermit !== null && (
                <p className="text-xs text-slate-600">Permit guide: Kerala {formatMasterPrice(vehicle.keralaPermit)} · Karnataka {formatMasterPrice(vehicle.karnatakaPermit)}</p>
              )}
            </div>
            <button type="button" className="shrink-0 rounded-md border border-blue-200 bg-white px-2 py-1 text-xs font-semibold text-[#23528e] disabled:opacity-50"
              onClick={() => addVehicle(vehicle)} aria-label={"Add " + vehicle.name} disabled={day.master_vehicle_id === vehicle.id}
            >{day.master_vehicle_id === vehicle.id ? "Selected" : "Add to day"}</button>
          </li>
        ))}
        {matches.map((entry) => {
          const rate = season === "seasonal" ? entry.seasonalPrice : entry.offSeasonPrice;
          return (
            <li key={entry.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0 break-words text-sm">
                <p className="font-semibold">{entry.name}</p>
                <p className="text-xs text-slate-600">{[MASTER_LABELS[entry.kind], entry.location?.name, masterEntryHasRates(entry.kind) && rate !== null ? formatMasterPrice(rate) : null].filter(Boolean).join(" · ")}</p>
              </div>
              <button type="button" className="shrink-0 rounded-md border border-blue-200 bg-white px-2 py-1 text-xs font-semibold text-[#23528e]" onClick={() => add(entry)} aria-label={"Add " + entry.name}>Add to day</button>
            </li>
          );
        })}
      </ul>
      {!matches.length && !vehicles.length && <p className="mt-2 text-sm text-slate-600">No matching entries.</p>}
    </details>
  );
}
