import { redirect } from "next/navigation";

export default function MasterDataRedirect() {
  redirect("/dashboard/itineraries/master-data/locations");
}
