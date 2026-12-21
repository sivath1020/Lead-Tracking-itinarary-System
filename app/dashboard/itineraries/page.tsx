import ItineraryPageView, { type ItinerarySearchParams } from "./ItineraryPageView";

export default async function ItinerariesPage({
  searchParams,
}: {
  searchParams: Promise<ItinerarySearchParams>;
}) {
  return <ItineraryPageView searchParams={searchParams} stepId={1} />;
}
