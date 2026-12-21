import LeadDetailsPage from "../LeadDetailsPage";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <LeadDetailsPage params={params} section="itineraries" />;
}
