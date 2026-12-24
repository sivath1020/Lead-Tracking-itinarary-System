import Link from "next/link";
import { Database } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { getItineraryAccess, itineraryListUrl } from "./data";
import StandaloneItineraryWrapper from "./StandaloneItineraryWrapper";
import SavedBanner from "./SavedBanner";
import AdminItinerariesView, { type AdminItineraryRow } from "./AdminItinerariesView";

const itineraryLeadSelect = {
  id: true,
  lead_number: true,
  customer_name: true,
  phone: true,
  whatsapp: true,
  email: true,
  customer_location: true,
  destination: true,
  destination_type: true,
  departure_city: true,
  travel_date: true,
  hotel_category: true,
  hotel_preference: true,
  season_type: true,
  vehicle_preference: true,
  pickup_location: true,
  drop_location: true,
  adults: true,
  children: true,
  child_ages: true,
  group_type: true,
  employee_id: true,
  created_at: true,
  lead_source: true,
  priority: true,
  branch: { select: { branch_name: true } },
  team_leader: { select: { name: true } },
  employee: { select: { name: true } },
  remarks: { select: { id: true, remark: true }, orderBy: { created_at: "asc" } },
} satisfies Prisma.LeadSelect;

export type ItinerarySearchParams = {
  id?: string;
  lead?: string;
  new?: string;
  saved?: string;
  master?: string;
};

const primary =
  "inline-flex rounded-lg bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800";
const textLink = "text-sm font-semibold text-[#23528e] hover:underline";

export default async function ItineraryPageView({
  searchParams,
  stepId,
  fromStepRoute = false,
}: {
  searchParams: Promise<ItinerarySearchParams>;
  stepId: number;
  fromStepRoute?: boolean;
}) {
  const query = await searchParams;
  const leadId = typeof query.lead === "string" ? query.lead : undefined;
  const id = typeof query.id === "string" ? query.id : undefined;
  const { leadScope, itineraryScope, isAdminView } = await getItineraryAccess();

  const [lead, itinerary] = await Promise.all([
    leadId
      ? prisma.lead.findFirst({
        where: { id: leadId, ...leadScope },
        select: itineraryLeadSelect,
      })
      : null,
    id
      ? prisma.itinerary.findFirst({
        where: { id, ...itineraryScope, ...(leadId ? { lead_id: leadId } : {}) },
        include: { lead: { select: itineraryLeadSelect } },
      })
      : null,
  ]);

  if ((leadId && !lead) || (id && !itinerary)) notFound();

  const listUrl = itineraryListUrl(leadId);
  const editing = fromStepRoute || Boolean(itinerary || query.new === "1");

  // Redirect /dashboard/itineraries?master=1 to /dashboard/itineraries/master-data/locations
  if (!fromStepRoute && query.master === "1") {
    redirect("/dashboard/itineraries/master-data/locations");
  }

  // Redirect /dashboard/itineraries?new=1 or ?id=... to /dashboard/itineraries/customer?...
  if (!fromStepRoute && editing) {
    const params = new URLSearchParams();
    if (leadId) params.set("lead", leadId);
    if (id) params.set("id", id);
    if (query.new === "1") params.set("new", "1");
    if (query.saved === "1") params.set("saved", "1");
    const qs = params.toString();
    redirect(`/dashboard/itineraries/customer${qs ? `?${qs}` : ""}`);
  }

  const [itineraries, allBranches, masterLocations, leads, advisors] = await Promise.all([
    editing
      ? Promise.resolve([])
      : prisma.itinerary.findMany({
        where: { ...itineraryScope, ...(leadId ? { lead_id: leadId } : {}) },
        orderBy: { updated_at: "desc" },
        select: {
          id: true,
          title: true,
          customer_name: true,
          destination: true,
          status: true,
          created_at: true,
          updated_at: true,
          lead: {
            select: {
              lead_number: true,
              branch: { select: { branch_name: true } },
              employee: { select: { name: true, employee_id: true, role: true } },
              team_leader: { select: { name: true, employee_id: true, role: true } },
            },
          },
          owner: {
            select: {
              name: true,
              employee_id: true,
              role: true,
              branch: { select: { branch_name: true } },
            },
          },
          advisor: {
            select: {
              name: true,
              employee_id: true,
              role: true,
              branch: { select: { branch_name: true } },
            },
          },
        },
      }),
    !editing
      ? prisma.branch.findMany({
        where: { active: true },
        orderBy: { branch_name: "asc" },
        select: { branch_name: true },
      })
      : Promise.resolve([]),
    !editing
      ? prisma.itineraryMasterEntry.findMany({
        where: { kind: "LOCATION" },
        orderBy: { name: "asc" },
        select: { id: true, name: true, locationId: true },
      })
      : Promise.resolve([]),
    editing && !lead
      ? prisma.lead.findMany({
        where: leadScope,
        orderBy: { updated_at: "desc" },
        take: 250,
        select: itineraryLeadSelect,
      })
      : Promise.resolve([]),
    editing
      ? prisma.user.findMany({
        where: { active: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, employee_id: true, role: true },
      })
      : Promise.resolve([]),
  ]);

  const { lead: itineraryLead, ...savedItinerary } = itinerary ?? {};
  const linkedLeadId = itinerary?.lead_id ?? lead?.id ?? null;

  return (
    <div className="mx-auto max-w-6xl space-y-3 text-slate-900">
      {(!editing || linkedLeadId) && (
        <header className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-4">
            {!editing && (
              <h1 className="flex items-center gap-2.5 text-2xl font-bold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/itineraries-icon.png?v=2" alt="" className="h-7 w-7 object-contain" />
                {lead ? "Lead itineraries" : "Itineraries"}
              </h1>
            )}
            {linkedLeadId && lead && (
              <Link href={`/dashboard/leads/${linkedLeadId}`} className={textLink}>
                Back to lead {lead.lead_number}
              </Link>
            )}
          </div>
          {!editing && (
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard/itineraries/master-data/locations"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#23528e] hover:bg-slate-50"
              >
                <Database size={15} /> Master Data
              </Link>
              <Link href={`/dashboard/itineraries/customer${leadId ? `?lead=${encodeURIComponent(leadId)}&new=1` : "?new=1"}`} className={primary}>
                + New Itinerary
              </Link>
            </div>
          )}
        </header>
      )}

      {editing ? (
        <>
          {itinerary && query.saved === "1" && <SavedBanner />}
          <StandaloneItineraryWrapper
            key={itinerary?.id ?? linkedLeadId ?? "standalone"}
            initialItinerary={itinerary ? savedItinerary : null}
            lockedLead={lead}
            leads={!lead && itineraryLead && !leads.some((item) => item.id === itineraryLead.id)
              ? [itineraryLead, ...leads]
              : leads}
            advisors={advisors}
            initialStep={stepId}
            stepBasePath="/dashboard/itineraries"
            backControl={
              <Link
                href={listUrl}
                aria-label="Back to itineraries"
                title="Back to itineraries"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/actions/back-icon.png" alt="" className="h-9 w-9 object-contain" />
              </Link>
            }
          />
        </>
      ) : (
        <AdminItinerariesView
          leadId={leadId}
          isAdminView={isAdminView}
          branches={allBranches.map((b) => b.branch_name)}
          masterLocations={masterLocations}
          itineraries={itineraries.map<AdminItineraryRow>((item) => {
            const branchName =
              item.lead?.branch?.branch_name ??
              item.owner?.branch?.branch_name ??
              item.advisor?.branch?.branch_name ??
              "Unassigned Branch";
            const creator = item.owner ?? item.lead?.employee ?? item.lead?.team_leader ?? null;
            const completer = item.advisor ?? (item.status === "FINAL" ? creator : null);
            return {
              id: item.id,
              title: item.title,
              customer_name: item.customer_name,
              destination: item.destination,
              status: item.status,
              created_at: item.created_at.toISOString(),
              updated_at: item.updated_at.toISOString(),
              lead_number: item.lead?.lead_number ?? null,
              branch_name: branchName,
              created_by_name: creator?.name ?? "—",
              created_by_emp_id: creator?.employee_id ?? null,
              created_by_role: creator?.role ?? null,
              completed_by_name: completer?.name ?? null,
              completed_by_emp_id: completer?.employee_id ?? null,
              completed_by_role: completer?.role ?? null,
            };
          })}
        />
      )}
    </div>
  );
}
