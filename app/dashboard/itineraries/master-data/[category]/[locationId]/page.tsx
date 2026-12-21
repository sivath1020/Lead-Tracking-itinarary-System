import { notFound } from "next/navigation";
import { getMasterTypeBySlug } from "@/app/lib/itineraryMasterData";
import { MasterDataContent } from "@/app/components/ItineraryMasterDataInline";

export default async function MasterDataLocationDetailPage({
  params,
}: {
  params: Promise<{ category: string; locationId: string }>;
}) {
  const { category, locationId } = await params;
  const kind = getMasterTypeBySlug(category);
  if (!kind) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-3 text-slate-900">
      <MasterDataContent
        initialKind={kind}
        basePath="/dashboard/itineraries/master-data"
        selectedLocationId={locationId}
        backHref="/dashboard/itineraries"
      />
    </div>
  );
}
