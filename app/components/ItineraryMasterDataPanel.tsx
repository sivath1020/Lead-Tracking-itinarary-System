"use client";

import Link from "next/link";
import { ChevronRight, Plus, Search } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import VehicleTariffGuide from "./VehicleTariffGuide";
import { useState, type FormEvent } from "react";
import {
  BED_SHARING_OPTIONS,
  HOTEL_CATEGORIES,
  formatMasterPrice,
  getMasterSlugByType,
  masterEntryHasRates,
  type MasterEntry,
  type MasterType,
} from "@/app/lib/itineraryMasterData";

const emptyDraft = {
  kindOverride: "" as "" | MasterType,
  name: "",
  locationId: "",
  hotelCategory: "",
  bedSharing: "",
  description: "",
  seasonalPrice: "",
  offSeasonPrice: "",
};
const field = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-violet-600";
const primary = "inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-800 disabled:opacity-50";
const tab = "inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:opacity-60";
const activeTab = tab + " bg-violet-700 text-white shadow-sm";
const inactiveTab = tab + " bg-slate-100 text-slate-700 hover:bg-violet-50";

const PANEL_TABS: ReadonlyArray<{ type: MasterType; label: string; icon: string }> = [
  { type: "LOCATION", label: "Locations & Tourist Places", icon: "/images/master-data/locations.png" },
  { type: "TRANSPORT", label: "Vehicles", icon: "/images/master-data/vehicles.png" },
  { type: "HOTEL", label: "Hotels / Hostels", icon: "/images/master-data/hotels-hostels.png" },
];

const categoryLabels = {
  LOCATION: "Locations & Tourist Places",
  SIGHTSEEING: "Locations & Tourist Places",
  TRANSPORT: "Vehicles",
  HOTEL: "Hotels / Hostels",
};
const categorySingularLabels: Record<MasterType, string> = {
  LOCATION: "Location / Place",
  SIGHTSEEING: "Tourist Place",
  TRANSPORT: "Vehicle",
  HOTEL: "Hotel / Hostel",
};

export default function ItineraryMasterDataPanel({
  initialEntries,
  canManage,
  initialKind = "LOCATION",
  basePath,
  selectedLocationId,
  backHref,
}: {
  initialEntries: MasterEntry[];
  canManage: boolean;
  initialKind?: MasterType;
  basePath?: string;
  selectedLocationId?: string;
  backHref?: string;
}) {
  const router = useRouter();
  const [entries, setEntries] = useState(initialEntries);
  const [localKind, setLocalKind] = useState<MasterType>(initialKind);
  const [localLocationId, setLocalLocationId] = useState<string | undefined>(selectedLocationId);
  const rawKind = basePath ? initialKind : localKind;
  const activeLocationId = basePath ? selectedLocationId : localLocationId;
  const isLocationsTab = rawKind === "LOCATION" || rawKind === "SIGHTSEEING";
  const kind: MasterType = isLocationsTab ? "LOCATION" : rawKind;
  const [formOpen, setFormOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [editing, setEditing] = useState<string>();
  const [draft, setDraft] = useState(emptyDraft);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  function navigateToLocation(locId?: string) {
    closeForm();
    if (basePath) {
      router.push(locId ? `${basePath}/locations/${locId}` : `${basePath}/locations`);
    } else {
      setLocalLocationId(locId);
    }
  }

  const effectiveSaveKind: MasterType = isLocationsTab
    ? (draft.kindOverride || "LOCATION")
    : kind;

  const locations = entries.filter((entry) => entry.kind === "LOCATION");
  const sightseeingEntries = entries.filter((entry) => entry.kind === "SIGHTSEEING");
  const locationFilterIds = (() => {
    if (!locationFilter) return null;
    const ids = new Set<string>([locationFilter]);
    let added = true;
    while (added) {
      added = false;
      for (const loc of locations) {
        if (loc.locationId && ids.has(loc.locationId) && !ids.has(loc.id)) {
          ids.add(loc.id);
          added = true;
        }
      }
    }
    return ids;
  })();
  const term = query.trim().toLowerCase();
  const filtered = entries.filter((entry) =>
    entry.kind === kind &&
    (!locationFilterIds || (entry.locationId !== null && locationFilterIds.has(entry.locationId))) &&
    (!term ||
      [entry.name, entry.location?.name, entry.hotelCategory, entry.bedSharing, entry.description].some((value) =>
        value?.toLowerCase().includes(term)
      ))
  );
  const hasRates = masterEntryHasRates(effectiveSaveKind);
  const update = (key: keyof typeof draft, value: string) => setDraft((previous) => ({ ...previous, [key]: value }));

  function closeForm() {
    setFormOpen(false);
    setEditing(undefined);
    setDraft(emptyDraft);
    setMessage("");
  }

  function openAddForm(targetKind: MasterType, defaultLocationId = "") {
    setEditing(undefined);
    setMessage("");
    setDraft({
      ...emptyDraft,
      kindOverride: targetKind,
      locationId: defaultLocationId,
    });
    setFormOpen(true);
  }

  function openEditForm(entry: MasterEntry) {
    setEditing(entry.id);
    setMessage("");
    setDraft({
      kindOverride: entry.kind,
      name: entry.name,
      locationId: entry.locationId ?? "",
      hotelCategory: entry.hotelCategory ?? "",
      bedSharing: entry.bedSharing ?? "",
      description: entry.description,
      seasonalPrice: entry.seasonalPrice?.toString() ?? "",
      offSeasonPrice: entry.offSeasonPrice?.toString() ?? "",
    });
    setFormOpen(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/itinerary-master-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing,
          kind: effectiveSaveKind,
          name: draft.name,
          locationId: draft.locationId,
          hotelCategory: draft.hotelCategory,
          bedSharing: draft.bedSharing,
          description: draft.description,
          seasonalPrice: draft.seasonalPrice === "" ? null : Number(draft.seasonalPrice),
          offSeasonPrice: draft.offSeasonPrice === "" ? null : Number(draft.offSeasonPrice),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? `Could not save this entry (HTTP ${response.status}).`);
      if (!result?.entry) throw new Error("Server returned an empty response.");
      const saved: MasterEntry = result.entry;
      setEntries((previous) => {
        const updated = previous.filter((entry) => entry.id !== saved.id).map((entry) =>
          entry.locationId === saved.id ? { ...entry, location: { name: saved.name } } : entry);
        return [...updated, saved].sort((a, b) => a.name.localeCompare(b.name));
      });
      closeForm();
      setMessage("Entry saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this entry.");
    } finally {
      setPending(false);
    }
  }

  const topDestinations = locations.filter((loc) => !loc.locationId);
  const subLocationsByParent = new Map<string, MasterEntry[]>();
  for (const loc of locations) {
    if (loc.locationId) {
      const list = subLocationsByParent.get(loc.locationId) ?? [];
      list.push(loc);
      subLocationsByParent.set(loc.locationId, list);
    }
  }

  function matchesSearch(entry: MasterEntry) {
    if (!term) return true;
    return [entry.name, entry.location?.name, entry.description].some((v) =>
      v?.toLowerCase().includes(term),
    );
  }

  return (
    <section aria-label="Master Data" className="space-y-4 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {backHref ? (
          <div className="flex items-center gap-3">
            <Link
              href={backHref}
              aria-label="Back to itineraries"
              title="Back to itineraries"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-blue-700"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/actions/back-icon.png" alt="" className="h-9 w-9 object-contain" />
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-[#081F3A]">Master Data</h1>
          </div>
        ) : (
          <div />
        )}
        <div className="relative w-full sm:w-64">
          <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search master data"
            placeholder={`Search ${isLocationsTab ? "locations & places" : kind === "HOTEL" ? "hotels" : "vehicles"}...`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 shadow-2xs placeholder-slate-400 focus-visible:outline-2 focus-visible:outline-violet-600"
          />
        </div>
      </div>

      <div role="group" aria-label="Master data sections" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-2.5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {PANEL_TABS.map((t) => {
            const isActive = t.type === "LOCATION" ? isLocationsTab : kind === t.type;
            return (
              <button key={t.type} type="button" aria-pressed={isActive} aria-controls="master-data-section" disabled={pending}
                className={isActive ? activeTab : inactiveTab}
                onClick={() => {
                  if (isActive) return;
                  setLocalKind(t.type);
                  setLocationFilter("");
                  closeForm();
                  if (basePath) {
                    router.push(`${basePath}/${getMasterSlugByType(t.type)}`);
                  }
                }}>
                <Image src={t.icon} alt="" width={28} height={28} unoptimized className="h-7 w-7 shrink-0 object-contain" />
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isLocationsTab && (
            <select aria-label="Filter by location" className={field + " sm:w-48"} value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}>
              <option value="">All Locations</option>
              {locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
            </select>
          )}
          {canManage && !formOpen && isLocationsTab && !activeLocationId && (
            <button type="button" className={primary + " shrink-0"} onClick={() => openAddForm("LOCATION")}>
              <Plus size={16} aria-hidden="true" /> Add Destination
            </button>
          )}
          {canManage && !formOpen && !isLocationsTab && (
            <button type="button" className={primary + " shrink-0"} onClick={() => openAddForm(kind)}>
              <Plus size={16} aria-hidden="true" /> Add {categorySingularLabels[kind]}
            </button>
          )}
        </div>
      </div>
      <div id="master-data-section" className="space-y-4">
        {canManage && formOpen && (
          <form onSubmit={save} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
            <h4 className="font-semibold">
              {editing ? "Edit" : "Add"}{" "}
              {isLocationsTab
                ? effectiveSaveKind === "SIGHTSEEING"
                  ? `Tourist Place${draft.locationId ? ` in ${locations.find((l) => l.id === draft.locationId)?.name ?? ""}` : ""}`
                  : draft.locationId
                    ? `Sub-Location under ${locations.find((l) => l.id === draft.locationId)?.name ?? ""}`
                    : "Destination"
                : categorySingularLabels[effectiveSaveKind]}
            </h4>
            <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">Name<input required maxLength={160} className={field} value={draft.name} onChange={(event) => update("name", event.target.value)} /></label>
              {!isLocationsTab && (
                <label className="text-sm font-medium">Location
                  <select className={field} value={draft.locationId} onChange={(event) => update("locationId", event.target.value)}>
                    <option value="">Any location</option>
                    {locations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.location?.name ? `${location.location.name} → ${location.name}` : location.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {hasRates && <>
                <label className="text-sm font-medium">{effectiveSaveKind === "HOTEL" ? "Seasonal Price (₹) *" : "Seasonal price (₹)"}<input className={field} required type="number" min="0" max="100000000" step="0.01" placeholder="Enter seasonal price" value={draft.seasonalPrice} onChange={(event) => update("seasonalPrice", event.target.value)} /></label>
                <label className="text-sm font-medium">{effectiveSaveKind === "HOTEL" ? "Unseasonal Price (₹) *" : "Off-season price (₹)"}<input className={field} required type="number" min="0" max="100000000" step="0.01" placeholder="Enter unseasonal price" value={draft.offSeasonPrice} onChange={(event) => update("offSeasonPrice", event.target.value)} /></label>
              </>}
              {effectiveSaveKind === "HOTEL" && (
                <>
                  <label className="text-sm font-medium">Hotel Category
                    <select className={field} value={draft.hotelCategory} onChange={(event) => update("hotelCategory", event.target.value)}>
                      <option value="">Select category</option>
                      {HOTEL_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-medium">Bed Sharing
                    <select className={field} value={draft.bedSharing} onChange={(event) => update("bedSharing", event.target.value)}>
                      <option value="">Select bed sharing</option>
                      {BED_SHARING_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </label>
                </>
              )}
              {hasRates && (
                <p className="text-xs text-slate-600 sm:col-span-2">{effectiveSaveKind === "HOTEL" ? "Both Seasonal Price and Unseasonal Price are required (per room, per night)." : "Prices are per vehicle, per day."}</p>
              )}
              <label className="text-sm font-medium sm:col-span-2">
                {effectiveSaveKind === "SIGHTSEEING" ? "Tourist Place Details / Suggested Sentence" : "Suggested itinerary sentence"}
                <textarea rows={2} maxLength={1500} className={field} value={draft.description} onChange={(event) => update("description", event.target.value)} />
              </label>
            </fieldset>
            <div className="flex items-center gap-3">
              <button type="submit" className={primary} disabled={pending}>{pending ? "Saving…" : "Save entry"}</button>
              <button type="button" className="text-sm font-semibold text-slate-700" disabled={pending} onClick={closeForm}>Cancel</button>
              {message && <span role="status" className="text-sm">{message}</span>}
            </div>
          </form>
        )}
        {kind === "TRANSPORT" && <VehicleTariffGuide search={term} />}
        {kind === "TRANSPORT" && <h3 className="font-bold text-slate-900">Custom Vehicle Rates</h3>}
        {!formOpen && message && <p role="status" className="text-sm text-slate-700">{message}</p>}

        {isLocationsTab ? (() => {
          const activeLocation = activeLocationId
            ? locations.find((l) => l.id === activeLocationId) ?? null
            : null;
          const parentLocation = activeLocation?.locationId
            ? locations.find((l) => l.id === activeLocation.locationId) ?? null
            : null;

          if (!activeLocation) {
            const visibleDestinations = topDestinations.filter((dest) => {
              if (!term) return true;
              const subLocs = subLocationsByParent.get(dest.id) ?? [];
              return (
                matchesSearch(dest) ||
                subLocs.some(
                  (sub) =>
                    matchesSearch(sub) ||
                    sightseeingEntries.some((s) => s.locationId === sub.id && matchesSearch(s)),
                ) ||
                sightseeingEntries.some((s) => s.locationId === dest.id && matchesSearch(s))
              );
            });

            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleDestinations.map((dest) => {
                  const subLocs = subLocationsByParent.get(dest.id) ?? [];
                  const directPlaces = sightseeingEntries.filter((s) => s.locationId === dest.id);
                  const totalPlaces =
                    directPlaces.length +
                    subLocs.reduce(
                      (sum, sub) => sum + sightseeingEntries.filter((s) => s.locationId === sub.id).length,
                      0,
                    );
                  return (
                    <div
                      key={dest.id}
                      onClick={() => navigateToLocation(dest.id)}
                      className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md"
                    >
                      <div className="text-left space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-bold text-[#081F3A]">{dest.name}</h4>
                          <ChevronRight size={18} className="text-violet-600 shrink-0" />
                        </div>
                        <p className="text-xs font-medium text-violet-700">
                          {subLocs.length} sub-location{subLocs.length === 1 ? "" : "s"} · {totalPlaces} tourist place{totalPlaces === 1 ? "" : "s"}
                        </p>
                        {dest.description && (
                          <p className="text-xs text-slate-600 line-clamp-2">{dest.description}</p>
                        )}
                      </div>
                      {canManage && (
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigateToLocation(dest.id);
                            }}
                            className="font-semibold text-violet-700 hover:underline"
                          >
                            Open {dest.name}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditForm(dest);
                            }}
                            className="font-semibold text-slate-600 hover:text-violet-700 hover:underline"
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {!visibleDestinations.length && (
                  <div className="sm:col-span-2 lg:col-span-3 rounded-2xl bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
                    No destinations found.
                  </div>
                )}
              </div>
            );
          }

          const subLocs = (subLocationsByParent.get(activeLocation.id) ?? []).filter((sub) => {
            if (!term) return true;
            return (
              matchesSearch(sub) ||
              sightseeingEntries.some((s) => s.locationId === sub.id && matchesSearch(s))
            );
          });
          const directPlaces = sightseeingEntries
            .filter((s) => s.locationId === activeLocation.id)
            .filter(matchesSearch);

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigateToLocation(parentLocation?.id)}
                    aria-label={parentLocation ? `Back to ${parentLocation.name}` : "Back to Destinations"}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/actions/back-icon.png" alt="" className="h-5 w-5 object-contain" />
                    {parentLocation ? parentLocation.name : "All Destinations"}
                  </button>
                  <div className="min-w-0">
                    <h4 className="text-lg font-bold text-[#081F3A]">{activeLocation.name}</h4>
                    {activeLocation.description && (
                      <p className="text-xs text-slate-600">{activeLocation.description}</p>
                    )}
                  </div>
                </div>
                {canManage && (
                  <div className="flex flex-wrap items-center gap-2">
                    {!activeLocation.locationId && (
                      <button
                        type="button"
                        onClick={() => openAddForm("LOCATION", activeLocation.id)}
                        className={primary}
                      >
                        <Plus size={15} /> Add Sub-Location
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openAddForm("SIGHTSEEING", activeLocation.id)}
                      className={activeLocation.locationId ? primary : "inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-100"}
                    >
                      <Plus size={15} /> Add Tourist Place
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(activeLocation)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Edit {activeLocation.name}
                    </button>
                  </div>
                )}
              </div>

              {subLocs.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {subLocs.map((sub) => {
                    const count = sightseeingEntries.filter((s) => s.locationId === sub.id).length;
                    return (
                      <div
                        key={sub.id}
                        onClick={() => navigateToLocation(sub.id)}
                        className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md"
                      >
                        <div className="text-left space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h5 className="text-base font-bold text-[#081F3A]">{sub.name}</h5>
                            <ChevronRight size={18} className="text-violet-600 shrink-0" />
                          </div>
                          <p className="text-xs font-medium text-violet-700">
                            {count} tourist place{count === 1 ? "" : "s"}
                          </p>
                          {sub.description && (
                            <p className="text-xs text-slate-600 line-clamp-2">{sub.description}</p>
                          )}
                        </div>
                        {canManage && (
                          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigateToLocation(sub.id);
                              }}
                              className="font-semibold text-violet-700 hover:underline"
                            >
                              Open {sub.name}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditForm(sub);
                              }}
                              className="font-semibold text-slate-600 hover:text-violet-700 hover:underline"
                            >
                              Edit
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {directPlaces.length > 0 && (
                <div className="rounded-2xl bg-white p-4 shadow-sm space-y-2">
                  <h5 className="text-sm font-bold text-[#081F3A]">
                    Tourist Places in {activeLocation.name}
                  </h5>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {directPlaces.map((place) => (
                      <div key={place.id} className="flex flex-wrap items-start justify-between gap-3 px-3.5 py-3 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900">{place.name}</p>
                          <p className="text-xs text-slate-600 whitespace-pre-wrap mt-0.5">{place.description || "—"}</p>
                        </div>
                        {canManage && (
                          <button type="button" onClick={() => openEditForm(place)} className="text-xs font-semibold text-violet-700 hover:underline shrink-0">
                            Edit
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {subLocs.length === 0 && directPlaces.length === 0 && (
                <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
                  No sub-locations or tourist places in {activeLocation.name} yet.
                </div>
              )}
            </div>
          );
        })() : (
          <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
            <table className="w-full min-w-[35rem] text-left text-sm">
              <caption className="sr-only">{categoryLabels[kind]} master data</caption>
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-3 py-3">Name</th>
                  <th scope="col" className="px-3 py-3">Location</th>
                  {kind === "HOTEL" && <th scope="col" className="px-3 py-3">Category</th>}
                  {kind === "HOTEL" && <th scope="col" className="px-3 py-3">Bed Sharing</th>}
                  <th scope="col" className="px-3 py-3">Details</th>
                  {hasRates && <>
                    <th scope="col" className="px-3 py-3">Seasonal</th>
                    <th scope="col" className="px-3 py-3">Off-season</th>
                  </>}
                  {canManage && <th scope="col" className="px-3 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <th scope="row" className="px-3 py-3 font-semibold text-slate-900">
                      {entry.name}{entry.id.startsWith("demo-") && <span className="ml-1 text-xs font-normal text-slate-500">(Sample)</span>}
                    </th>
                    <td className="px-3 py-3 text-slate-600">{entry.location?.name ?? "—"}</td>
                    {kind === "HOTEL" && <td className="px-3 py-3 text-slate-600">{entry.hotelCategory || "—"}</td>}
                    {kind === "HOTEL" && <td className="px-3 py-3 text-slate-600">{entry.bedSharing || "—"}</td>}
                    <td className="min-w-36 whitespace-pre-wrap break-words px-3 py-3 text-slate-600">{entry.description || "—"}</td>
                    {hasRates && <>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums">{entry.seasonalPrice === null ? "—" : formatMasterPrice(entry.seasonalPrice)}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums">{entry.offSeasonPrice === null ? "—" : formatMasterPrice(entry.offSeasonPrice)}</td>
                    </>}
                    {canManage && <td className="px-3 py-3 text-right">
                      <button type="button" disabled={pending} aria-label={"Edit " + entry.name}
                        className="font-semibold text-violet-700 hover:underline disabled:opacity-50" onClick={() => openEditForm(entry)}>Edit</button>
                    </td>}
                  </tr>
                ))}
                {!filtered.length && (
                  <tr><td colSpan={3 + (kind === "HOTEL" ? 2 : 0) + (hasRates ? 2 : 0) + Number(canManage)}
                    className="px-3 py-9 text-center text-slate-600">No matching records.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
