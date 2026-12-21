import { notFound } from "next/navigation";
import { getMasterTypeBySlug } from "@/app/lib/itineraryMasterData";
import { MasterDataContent } from "@/app/components/ItineraryMasterDataInline";

export default async function MasterDataCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const kind = getMasterTypeBySlug(category);
  if (!kind) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-3 text-slate-900">
      <MasterDataContent
        initialKind={kind}
        basePath="/dashboard/itineraries/master-data"
        backHref="/dashboard/itineraries"
      />
    </div>
  );
}
