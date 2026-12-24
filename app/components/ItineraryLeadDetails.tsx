"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatDateDDMMYYYY } from "@/app/lib/dateFormat";
import type { LeadOptionForItinerary } from "@/app/lib/itinerary";

export default function ItineraryLeadDetails({ lead }: { lead: LeadOptionForItinerary }) {
  const [open, setOpen] = useState(false);

  const values: [string, string | number | null | undefined][] = [
    ["Lead ID", lead.lead_number],
    ["Lead Received Date", formatDateDDMMYYYY(lead.created_at)],
    ["Client Name", lead.customer_name],
    ["Contact Number", lead.phone],
    ["WhatsApp Number", lead.whatsapp],
    ["Email", lead.email],
    ["Destination", lead.destination],
    ["Destination Type", lead.destination_type],
    ["Date of Travel", formatDateDDMMYYYY(lead.travel_date)],
    ["Departure City", lead.departure_city],
    ["Customer Location", lead.customer_location],
    ["Hotel Category", lead.hotel_category],
    ["Hotels", lead.hotel_preference],
    ["Season", lead.season_type === "off-season" ? "Unseasonal" : lead.season_type === "seasonal" ? "Seasonal" : null],
    ["Vehicles", lead.vehicle_preference],
    ["Pick-up Location", lead.pickup_location],
    ["Drop Location", lead.drop_location],
    ["Adults", lead.adults],
    ["Children", lead.children],
    ["Child Ages", Array.isArray(lead.child_ages) ? lead.child_ages.join(", ") : null],
    ["Group Type", lead.group_type],
    ["Lead Source", lead.lead_source],
    ["Lead Priority", lead.priority],
    ["Branch", lead.branch?.branch_name],
    ["Team Leader / Leads Allocator", lead.team_leader?.name],
    ["Employee", lead.employee?.name],
  ];

  return (
    <section
      aria-label="Linked lead details"
      className="mb-4 overflow-hidden rounded-xl border border-indigo-200/80 border-l-4 border-l-indigo-500 bg-indigo-50/25 shadow-2xs print:hidden"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-indigo-50/70"
      >
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-950">
          <ChevronDown
            size={15}
            className={`text-indigo-600 transition-transform ${open ? "rotate-180" : "-rotate-90"}`}
          />
          Linked Lead Details
        </span>
        <span className="flex items-center gap-2 text-[11px] font-semibold">
          {lead.lead_number && (
            <span className="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-indigo-800 shadow-2xs">
              {lead.lead_number}
            </span>
          )}
          <span className="text-slate-600">{open ? "Click to hide" : "Click to view"}</span>
        </span>
      </button>

      {open && (
        <div className="border-t border-indigo-200/60 bg-white/80 p-4">
          <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {values.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</dt>
                <dd className="mt-0.5 break-words text-sm font-medium text-slate-900">
                  {value === 0 ? 0 : value || "—"}
                </dd>
              </div>
            ))}
            <div className="min-w-0 sm:col-span-2 lg:col-span-3 border-t border-slate-100 pt-2.5">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Admin Remark / Lead Requirement
              </dt>
              <dd className="mt-0.5 space-y-1 break-words text-sm text-slate-900">
                {lead.remarks?.length ? lead.remarks.map(({ id, remark }) => (
                  <p key={id} className="whitespace-pre-wrap">{remark}</p>
                )) : "—"}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
