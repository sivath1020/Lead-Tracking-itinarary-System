"use client";

import { useMemo, useState } from "react";
import { Check, Plus, RotateCcw } from "lucide-react";
import type { MasterEntry } from "@/app/lib/itineraryMasterData";
import type { ItineraryDay } from "@/app/lib/itinerary";

type BuilderMode = "arrival-leisure" | "arrival-sightseeing" | "excursion-drop";

const PICKUP_POINTS = [
  "Airport",
  "Railway Station",
  "Bus Stand",
  "Port / Cruise Terminal",
];

const START_POINTS = [
  "Hotel after breakfast",
  "Resort after breakfast",
  "Airport",
  "Railway Station",
];

const DROP_POINTS = [
  "Return to hotel for overnight stay",
  "Airport",
  "Railway Station",
  "Bus Stand",
];

const LEISURE_PRESETS = [
  "Evening free for leisure and relaxation at the hotel",
  "Evening leisure and beachside sunset walk",
  "Evening free for local market exploration and shopping",
  "Rest and unwind at the resort with leisure time",
];

export default function DaySentenceBuilder({
  day,
  destination,
  masterEntries,
  onApplySentence,
}: {
  day: ItineraryDay;
  destination?: string;
  masterEntries: MasterEntry[];
  onApplySentence: (sentence: string, updates?: Partial<ItineraryDay>) => void;
}) {
  const [activeMode, setActiveMode] = useState<BuilderMode | null>(null);
  const [pickupPoint, setPickupPoint] = useState("Airport");
  const [startPoint, setStartPoint] = useState("Hotel after breakfast");
  const [dropPoint, setDropPoint] = useState("Return to hotel for overnight stay");
  const [vehicleName, setVehicleName] = useState<string>(day.transport_note || "");
  const [hotelName, setHotelName] = useState(day.hotel || "");
  const [leisureText, setLeisureText] = useState(LEISURE_PRESETS[0]);
  const [sightLocationId, setSightLocationId] = useState(day.master_location_id || "");
  const [selectedPlaces, setSelectedPlaces] = useState<string[]>([]);
  const [outputFormat, setOutputFormat] = useState<"paragraph" | "keypoints">("paragraph");

  const locations = useMemo(() => {
    const allLocs = masterEntries.filter((e) => e.kind === "LOCATION");
    const destTerm = (destination || "").trim().toLowerCase();
    if (!destTerm) return allLocs;
    const parent = allLocs.find(
      (l) =>
        !l.locationId &&
        (l.name.trim().toLowerCase() === destTerm || destTerm.includes(l.name.trim().toLowerCase())),
    );
    if (!parent) return allLocs;
    const subs = allLocs.filter((l) => l.locationId === parent.id);
    return subs.length > 0 ? subs : [parent];
  }, [masterEntries, destination]);
  const vehicles = useMemo(
    () => masterEntries.filter((e) => e.kind === "TRANSPORT"),
    [masterEntries],
  );
  const hotels = useMemo(() => {
    const allHotels = masterEntries.filter((e) => e.kind === "HOTEL");
    const allowedLocIds = new Set(locations.map((l) => l.id));
    if (allowedLocIds.size === 0) return allHotels;
    const destFiltered = allHotels.filter((h) => h.locationId && allowedLocIds.has(h.locationId));
    return destFiltered.length > 0 ? destFiltered : allHotels;
  }, [masterEntries, locations]);

  const selectedLocation = useMemo(
    () =>
      locations.find((l) => l.id === sightLocationId) ??
      locations.find((l) => l.name.trim().toLowerCase() === (day.location || "").trim().toLowerCase()) ??
      null,
    [locations, sightLocationId, day.location],
  );

  const sightseeingForLocation = useMemo(
    () =>
      masterEntries.filter(
        (e) =>
          e.kind === "SIGHTSEEING" &&
          (!selectedLocation ||
            e.locationId === selectedLocation.id ||
            e.location?.name?.trim().toLowerCase() === selectedLocation.name.trim().toLowerCase()),
      ),
    [masterEntries, selectedLocation],
  );

  const previewSentence = useMemo(() => {
    const vehicleLabel = vehicleName.trim() || "private vehicle";
    const hotelLabel = hotelName.trim() || "hotel";
    const locLabel = selectedLocation?.name || day.location?.trim() || "local";
    const placesStr = selectedPlaces.join(", ");

    if (activeMode === "arrival-leisure") {
      const leisure = leisureText.trim().replace(/\.+$/, "");
      return `Pickup from ${pickupPoint} by ${vehicleLabel}, transfer to ${hotelLabel} and check-in.${leisure ? ` ${leisure}.` : ""}`;
    }

    if (activeMode === "arrival-sightseeing") {
      const sightPart = placesStr
        ? ` Later proceed for ${locLabel} sightseeing covering ${placesStr}.`
        : ` Later proceed for ${locLabel} sightseeing.`;
      return `Pickup from ${pickupPoint} by ${vehicleLabel}, transfer to ${hotelLabel} and check-in.${sightPart}`;
    }

    if (activeMode === "excursion-drop") {
      const isReturn = dropPoint === "Return to hotel for overnight stay";
      if (isReturn) {
        const sightPart = placesStr
          ? ` for ${locLabel} sightseeing covering ${placesStr}`
          : ` for ${locLabel} sightseeing`;
        return `Proceed from ${startPoint} by ${vehicleLabel}${sightPart}. Return to hotel for overnight stay.`;
      }
      const enRoutePart = placesStr
        ? ` with en-route ${locLabel} sightseeing covering ${placesStr}`
        : "";
      return `Check out from ${startPoint} and transfer by ${vehicleLabel}${enRoutePart} to ${dropPoint} for your onward journey.`;
    }

    return "";
  }, [
    activeMode,
    pickupPoint,
    startPoint,
    dropPoint,
    vehicleName,
    hotelName,
    leisureText,
    selectedLocation,
    day.location,
    selectedPlaces,
  ]);

  const previewOutput = useMemo(() => {
    if (!previewSentence) return "";
    if (outputFormat === "paragraph") return previewSentence;
    const parts = previewSentence
      .split(/\.\s+/)
      .map((s) => s.trim().replace(/\.+$/, ""))
      .filter(Boolean);
    return parts.map((p) => `• ${p}.`).join("\n");
  }, [previewSentence, outputFormat]);

  function togglePlace(placeName: string) {
    setSelectedPlaces((prev) =>
      prev.includes(placeName) ? prev.filter((item) => item !== placeName) : [...prev, placeName],
    );
  }

  function handleApply() {
    if (!previewOutput) return;
    const updates: Partial<ItineraryDay> = {};
    if (vehicleName.trim()) {
      const matchedVehicle = vehicles.find((v) => v.name === vehicleName.trim());
      if (matchedVehicle) updates.master_vehicle_id = matchedVehicle.id;
      updates.transport_note = vehicleName.trim();
    }
    if (activeMode !== "excursion-drop" && hotelName.trim()) updates.hotel = hotelName.trim();
    if ((activeMode === "arrival-sightseeing" || activeMode === "excursion-drop") && selectedLocation) {
      updates.location = selectedLocation.name;
      updates.master_location_id = selectedLocation.id;
    }
    onApplySentence(previewOutput, updates);
  }

  const selectClass =
    "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-violet-500 focus:outline-none";

  return (
    <div className="md:col-span-3 rounded-xl border border-violet-200/80 border-l-4 border-l-violet-500 bg-violet-50/50 px-3.5 py-2.5 space-y-2.5 shadow-2xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-violet-900 mr-1">
          Quick Sentence Builder:
        </span>
        {(
          [
            { id: "arrival-sightseeing", label: "1. Arrival + Sightseeing" },
            { id: "excursion-drop", label: "2. Sightseeing / Departure Drop" },
            { id: "arrival-leisure", label: "3. Arrival + Leisure" },
          ] as const
        ).map((opt) => {
          const isActive = activeMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setActiveMode(isActive ? null : opt.id)}
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                isActive
                  ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                  : "border-violet-200 bg-white text-violet-800 hover:bg-violet-100"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {activeMode && (
        <div className="rounded-lg border border-violet-200 bg-white p-3 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {activeMode === "excursion-drop" ? (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start / Pickup From</label>
                <select value={startPoint} onChange={(e) => setStartPoint(e.target.value)} className={selectClass}>
                  {START_POINTS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Arrival / Pickup Point</label>
                <select value={pickupPoint} onChange={(e) => setPickupPoint(e.target.value)} className={selectClass}>
                  {PICKUP_POINTS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Vehicle Name</label>
              <select value={vehicleName} onChange={(e) => setVehicleName(e.target.value)} className={selectClass}>
                <option value="">Select vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.name}>{v.name}</option>
                ))}
              </select>
            </div>

            {activeMode === "excursion-drop" ? (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Drop / End Point</label>
                <select value={dropPoint} onChange={(e) => setDropPoint(e.target.value)} className={selectClass}>
                  {DROP_POINTS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Hotel Check-in</label>
                <select value={hotelName} onChange={(e) => setHotelName(e.target.value)} className={selectClass}>
                  <option value="">Select hotel</option>
                  {hotels.map((h) => (
                    <option key={h.id} value={h.name}>
                      {h.name}{h.location?.name ? ` (${h.location.name})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {activeMode === "arrival-leisure" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Leisure Preset</label>
                <select
                  value={LEISURE_PRESETS.includes(leisureText) ? leisureText : "custom"}
                  onChange={(e) => {
                    if (e.target.value !== "custom") setLeisureText(e.target.value);
                  }}
                  className={selectClass}
                >
                  {LEISURE_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>{preset}</option>
                  ))}
                  <option value="custom">Custom leisure note</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Leisure Description (Editable)</label>
                <input
                  type="text"
                  value={leisureText}
                  onChange={(e) => setLeisureText(e.target.value)}
                  placeholder="e.g. Evening leisure at Baga Beach"
                  className={selectClass}
                />
              </div>
            </div>
          )}

          {(activeMode === "arrival-sightseeing" || activeMode === "excursion-drop") && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-semibold text-slate-600">Sightseeing Location:</label>
                  <select
                    value={selectedLocation?.id ?? ""}
                    onChange={(e) => {
                      setSightLocationId(e.target.value);
                      setSelectedPlaces([]);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-violet-500 focus:outline-none"
                  >
                    <option value="">All Locations</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.name}</option>
                    ))}
                  </select>
                </div>
                {selectedPlaces.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPlaces([])}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                  >
                    <RotateCcw size={11} /> Clear ({selectedPlaces.length})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {sightseeingForLocation.length > 0 ? (
                  sightseeingForLocation.map((place) => {
                    const order = selectedPlaces.indexOf(place.name);
                    const isPicked = order !== -1;
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => togglePlace(place.name)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                          isPicked
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-violet-50 hover:border-violet-200"
                        }`}
                      >
                        {isPicked ? <Check size={12} /> : <Plus size={12} />}
                        {isPicked ? `${order + 1}. ` : ""}
                        {place.name}
                      </button>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500">No sightseeing places found for this location.</p>
                )}
              </div>
            </div>
          )}

          <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">Sentence Preview:</span>
              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={outputFormat === "paragraph"}
                    onChange={() => setOutputFormat("paragraph")}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                  />
                  Paragraph
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={outputFormat === "keypoints"}
                    onChange={() => setOutputFormat("keypoints")}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                  />
                  Keypoints
                </label>
              </div>
            </div>
            <div className="whitespace-pre-line">{previewOutput}</div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveMode(null)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#5B21B6]"
            >
              <Plus size={13} />
              Add Sentence to Day Plan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
