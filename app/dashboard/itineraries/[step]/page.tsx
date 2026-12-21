import { notFound } from "next/navigation";
import { getItineraryStepBySlug } from "@/app/lib/itinerary";
import ItineraryPageView, { type ItinerarySearchParams } from "../ItineraryPageView";

export default async function ItineraryStepPage({
  params,
  searchParams,
}: {
  params: Promise<{ step: string }>;
  searchParams: Promise<ItinerarySearchParams>;
}) {
  const { step } = await params;
  const stepMeta = getItineraryStepBySlug(step);
  if (!stepMeta) {
    notFound();
  }

  return (
    <ItineraryPageView
      searchParams={searchParams}
      stepId={stepMeta.id}
      fromStepRoute
    />
  );
}
