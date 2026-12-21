"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import ItineraryBuilder from "@/app/components/ItineraryBuilder";
import { getItineraryStepSlug, type AdvisorOption, type LeadOptionForItinerary } from "@/app/lib/itinerary";

export default function StandaloneItineraryWrapper({
  initialItinerary,
  lockedLead,
  leads,
  advisors,
  backControl,
  initialStep = 1,
  stepBasePath = "/dashboard/itineraries",
}: {
  initialItinerary: Record<string, unknown> | null;
  lockedLead: LeadOptionForItinerary | null;
  leads: LeadOptionForItinerary[];
  advisors: AdvisorOption[];
  backControl: ReactNode;
  initialStep?: number;
  stepBasePath?: string;
}) {
  const router = useRouter();

  return (
    <ItineraryBuilder
      initialItinerary={initialItinerary}
      lockedLead={lockedLead}
      leads={leads}
      advisors={advisors}
      initialStep={initialStep}
      stepBasePath={stepBasePath}
      backControl={backControl}
      onSaved={(saved) => {
        const savedId = typeof saved.id === "string" ? saved.id : "";
        if (savedId) {
          const slug = getItineraryStepSlug(initialStep);
          const leadQuery = lockedLead?.id ? `lead=${encodeURIComponent(lockedLead.id)}&` : "";
          router.push(`${stepBasePath}/${slug}?${leadQuery}id=${savedId}&saved=1`);
          router.refresh();
        }
      }}
    />
  );
}
