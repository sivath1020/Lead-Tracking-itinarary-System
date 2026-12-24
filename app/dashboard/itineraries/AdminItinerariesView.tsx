"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Check, CheckCircle2, ChevronDown, Clock, FileText, MapPin, Search, UserCheck, X } from "lucide-react";

export type AdminItineraryRow = {
  id: string;
  title: string;
  customer_name: string;
  destination: string;
  status: string;
  created_at: string;
  updated_at: string;
  lead_number: string | null;
  branch_name: string;
  created_by_name: string;
  created_by_emp_id: string | null;
  created_by_role: string | null;
  completed_by_name: string | null;
  completed_by_emp_id: string | null;
  completed_by_role: string | null;
};

type BranchStat = {
  branch_name: string;
  total: number;
  completed: number;
  draft: number;
  members: string[];
};

function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export type MasterDestinationOption = {
  id: string;
  name: string;
  locationId: string | null;
};

export default function AdminItinerariesView({
  itineraries,
  branches,
  masterLocations = [],
  leadId,
  isAdminView = true,
}: {
  itineraries: AdminItineraryRow[];
  branches: string[];
  masterLocations?: MasterDestinationOption[];
  leadId?: string;
  isAdminView?: boolean;
}) {
  void isAdminView;
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [destinationSearch, setDestinationSearch] = useState("");
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState<string>("ALL");
  const destinationBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (destinationBoxRef.current && !destinationBoxRef.current.contains(e.target as Node)) {
        setDestinationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);
  const [selectedBranch, setSelectedBranch] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedUser, setSelectedUser] = useState<string>("ALL");

  const { destinationStats, resolveDestination } = useMemo(() => {
    const locById = new Map(masterLocations.map((l) => [l.id, l]));
    const topParents = masterLocations.filter((l) => !l.locationId);
    const parentNameByLower = new Map<string, string>();
    for (const p of topParents) {
      parentNameByLower.set(p.name.trim().toLowerCase(), p.name.trim());
    }
    for (const loc of masterLocations) {
      if (loc.locationId) {
        const parent = locById.get(loc.locationId);
        if (parent) {
          parentNameByLower.set(loc.name.trim().toLowerCase(), parent.name.trim());
        }
      }
    }

    const resolve = (raw: string) => {
      const trimmed = (raw || "").trim();
      if (!trimmed) return "Other";
      const lower = trimmed.toLowerCase();
      if (parentNameByLower.has(lower)) return parentNameByLower.get(lower)!;
      for (const p of topParents) {
        const pLower = p.name.trim().toLowerCase();
        if (lower.includes(pLower) || pLower.includes(lower)) return p.name.trim();
      }
      return trimmed
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ");
    };

    const countMap = new Map<string, number>();
    for (const p of topParents) {
      countMap.set(p.name.trim(), 0);
    }
    for (const item of itineraries) {
      const key = resolve(item.destination);
      countMap.set(key, (countMap.get(key) ?? 0) + 1);
    }
    const stats = Array.from(countMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { destinationStats: stats, resolveDestination: resolve };
  }, [itineraries, masterLocations]);

  const branchStats = useMemo<BranchStat[]>(() => {
    const map = new Map<string, { total: number; completed: number; draft: number; members: Set<string> }>();
    for (const b of branches) {
      map.set(b, { total: 0, completed: 0, draft: 0, members: new Set() });
    }
    for (const item of itineraries) {
      const key = item.branch_name || "Unassigned Branch";
      if (!map.has(key)) {
        map.set(key, { total: 0, completed: 0, draft: 0, members: new Set() });
      }
      const stat = map.get(key)!;
      stat.total += 1;
      if (item.status === "FINAL") stat.completed += 1;
      else stat.draft += 1;
      if (item.created_by_name && item.created_by_name !== "—") stat.members.add(item.created_by_name);
      if (item.completed_by_name) stat.members.add(item.completed_by_name);
    }
    return Array.from(map.entries())
      .map(([branch_name, s]) => ({
        branch_name,
        total: s.total,
        completed: s.completed,
        draft: s.draft,
        members: Array.from(s.members),
      }))
      .sort((a, b) => b.total - a.total || a.branch_name.localeCompare(b.branch_name));
  }, [branches, itineraries]);

  const userOptions = useMemo(() => {
    const names = new Set<string>();
    for (const item of itineraries) {
      if (item.created_by_name && item.created_by_name !== "—") names.add(item.created_by_name);
      if (item.completed_by_name) names.add(item.completed_by_name);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [itineraries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return itineraries.filter((item) => {
      if (selectedDestination !== "ALL" && resolveDestination(item.destination) !== selectedDestination) {
        return false;
      }
      if (
        destinationSearch.trim() &&
        selectedDestination === "ALL" &&
        !resolveDestination(item.destination).toLowerCase().includes(destinationSearch.trim().toLowerCase()) &&
        !(item.destination || "").toLowerCase().includes(destinationSearch.trim().toLowerCase())
      ) {
        return false;
      }
      if (selectedBranch !== "ALL" && item.branch_name !== selectedBranch) return false;
      if (selectedStatus === "FINAL" && item.status !== "FINAL") return false;
      if (selectedStatus === "DRAFT" && item.status === "FINAL") return false;
      if (
        selectedUser !== "ALL" &&
        item.created_by_name !== selectedUser &&
        item.completed_by_name !== selectedUser
      ) {
        return false;
      }
      if (q) {
        const hay = [
          item.title,
          item.customer_name,
          item.destination,
          item.lead_number ?? "",
          item.branch_name,
          item.created_by_name,
          item.completed_by_name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [itineraries, search, destinationSearch, selectedDestination, selectedBranch, selectedStatus, selectedUser, resolveDestination]);

  const totalCount = itineraries.length;
  const completedCount = itineraries.filter((i) => i.status === "FINAL").length;
  const draftCount = totalCount - completedCount;

  return (
    <div className="space-y-4">
      {/* KPI Summary (clickable quick-filter cards) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setSelectedStatus("ALL")}
          className={`rounded-xl border p-4 text-left shadow-2xs transition ${
            selectedStatus === "ALL"
              ? "border-[#23528e] bg-blue-50/40 ring-1 ring-[#23528e]"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Itineraries
            </span>
            <FileText size={16} className="text-[#23528e]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#081F3A] tabular-nums">{totalCount}</p>
        </button>
        <button
          type="button"
          onClick={() => setSelectedStatus(selectedStatus === "FINAL" ? "ALL" : "FINAL")}
          className={`rounded-xl border p-4 text-left shadow-2xs transition ${
            selectedStatus === "FINAL"
              ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
              : "border-emerald-200 bg-emerald-50/40 hover:border-emerald-400 hover:bg-emerald-50/70"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Completed
            </span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-800 tabular-nums">{completedCount}</p>
        </button>
        <button
          type="button"
          onClick={() => setSelectedStatus(selectedStatus === "DRAFT" ? "ALL" : "DRAFT")}
          className={`rounded-xl border p-4 text-left shadow-2xs transition ${
            selectedStatus === "DRAFT"
              ? "border-amber-500 bg-amber-50 ring-1 ring-amber-500"
              : "border-amber-200 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-50/70"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              In Draft
            </span>
            <Clock size={16} className="text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-800 tabular-nums">{draftCount}</p>
        </button>
      </div>

      {/* Browse by Destination (Single Searchable Select) */}
      {destinationStats.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#081F3A]">
              <MapPin size={14} className="text-[#6D28D9]" />
              Browse by Destination
            </span>
            <div ref={destinationBoxRef} className="relative w-full sm:w-72">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                role="combobox"
                aria-expanded={destinationOpen}
                aria-label="Search and select destination"
                value={
                  destinationOpen
                    ? destinationSearch
                    : selectedDestination === "ALL"
                    ? ""
                    : `${selectedDestination} (${destinationStats.find((d) => d.name === selectedDestination)?.count ?? 0})`
                }
                onFocus={() => {
                  setDestinationOpen(true);
                  setDestinationSearch("");
                }}
                onChange={(e) => {
                  setDestinationSearch(e.target.value);
                  setDestinationOpen(true);
                  if (selectedDestination !== "ALL") setSelectedDestination("ALL");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setDestinationOpen(false);
                }}
                placeholder={`Search or select destination (${totalCount})...`}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-8 pr-12 text-xs font-semibold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#6D28D9]"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {(selectedDestination !== "ALL" || destinationSearch.trim() !== "") && (
                  <button
                    type="button"
                    aria-label="Clear destination"
                    onClick={() => {
                      setSelectedDestination("ALL");
                      setDestinationSearch("");
                      setDestinationOpen(false);
                    }}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X size={13} />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Toggle destination list"
                  onClick={() => setDestinationOpen((prev) => !prev)}
                  className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <ChevronDown size={14} className={`transition-transform ${destinationOpen ? "rotate-180" : ""}`} />
                </button>
              </div>
              {destinationOpen && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDestination("ALL");
                      setDestinationSearch("");
                      setDestinationOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold transition ${
                      selectedDestination === "ALL"
                        ? "bg-violet-50 text-[#6D28D9]"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {selectedDestination === "ALL" && <Check size={12} />}
                      All Destinations
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {totalCount}
                    </span>
                  </button>
                  {destinationStats
                    .filter(
                      (dest) =>
                        !destinationSearch.trim() ||
                        dest.name.toLowerCase().includes(destinationSearch.trim().toLowerCase())
                    )
                    .map((dest) => {
                      const isActive = selectedDestination === dest.name;
                      return (
                        <button
                          key={dest.name}
                          type="button"
                          onClick={() => {
                            setSelectedDestination(dest.name);
                            setDestinationSearch("");
                            setDestinationOpen(false);
                          }}
                          className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold transition ${
                            isActive
                              ? "bg-violet-50 text-[#6D28D9]"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isActive ? <Check size={12} /> : <MapPin size={12} className="text-slate-400" />}
                            {dest.name}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {dest.count}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search itinerary, customer, destination, user..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#6D28D9] focus:outline-none focus:ring-1 focus:ring-[#6D28D9]"
          />
        </div>
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#6D28D9] focus:outline-none focus:ring-1 focus:ring-[#6D28D9]"
        >
          <option value="ALL">All Branches</option>
          {branchStats.map((b) => (
            <option key={b.branch_name} value={b.branch_name}>
              {b.branch_name} ({b.total})
            </option>
          ))}
        </select>
        <select
          value={selectedUser}
          onChange={(e) => setSelectedUser(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#6D28D9] focus:outline-none focus:ring-1 focus:ring-[#6D28D9]"
        >
          <option value="ALL">All Users</option>
          {userOptions.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#6D28D9] focus:outline-none focus:ring-1 focus:ring-[#6D28D9]"
        >
          <option value="ALL">All Statuses</option>
          <option value="FINAL">Completed (Finalized)</option>
          <option value="DRAFT">Draft</option>
        </select>
      </div>

      {/* Detailed Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No itineraries match the selected filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Itinerary &amp; Customer</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Created By</th>
                  <th className="px-4 py-3">Completed / Advisor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((item) => {
                  const href = `/dashboard/itineraries/customer?${leadId ? `lead=${encodeURIComponent(leadId)}&` : ""}id=${item.id}`;
                  const isFinal = item.status === "FINAL";
                  return (
                    <tr
                      key={item.id}
                      onClick={() => router.push(href)}
                      className="cursor-pointer transition hover:bg-violet-50/50"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={href}
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-[#081F3A] hover:text-[#6D28D9]"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-slate-600">
                          {item.customer_name} · {item.destination}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                          {item.lead_number ? `Lead ${item.lead_number}` : "Standalone"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-[#23528e]">
                          <Building2 size={12} />
                          {item.branch_name}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{item.created_by_name}</p>
                        {(item.created_by_emp_id || item.created_by_role) && (
                          <p className="text-[11px] text-slate-500">
                            {[item.created_by_emp_id, item.created_by_role?.replaceAll("_", " ")]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {item.completed_by_name ? (
                          <div className="flex items-start gap-1.5">
                            <UserCheck size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                            <div>
                              <p className="font-semibold text-slate-900">{item.completed_by_name}</p>
                              {(item.completed_by_emp_id || item.completed_by_role) && (
                                <p className="text-[11px] text-slate-500">
                                  {[item.completed_by_emp_id, item.completed_by_role?.replaceAll("_", " ")]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {isFinal ? item.created_by_name : "Pending"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isFinal
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {isFinal ? "Completed" : "Draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(item.updated_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={href}
                          className="inline-flex rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#23528e] hover:border-[#6D28D9] hover:text-[#6D28D9]"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
