import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { decrypt } from "@/app/lib/auth";

export async function getItineraryAccess() {
  const session = await decrypt((await cookies()).get("session")?.value);
  if (!session) redirect("/login");

  let leadScope: Prisma.LeadWhereInput;
  switch (session.role) {
    case "ADMIN":
    case "SUB_ADMIN":
    case "MANAGER":
      leadScope = {};
      break;
    case "TEAM_LEADER":
    case "LEADS_ALLOCATOR":
      leadScope = { team_leader_id: session.id };
      break;
    default:
      leadScope = { employee_id: session.id };
  }

  const isAdminView =
    session.role === "ADMIN" ||
    session.role === "SUB_ADMIN" ||
    session.role === "MANAGER";

  const itineraryScope: Prisma.ItineraryWhereInput = isAdminView
    ? {}
    : {
      OR: [
        { owner_id: session.id },
        { advisor_id: session.id },
        { lead: { is: leadScope } },
      ],
    };
  return {
    ownerId: session.id,
    role: session.role,
    isAdminView,
    leadScope,
    itineraryScope,
  };
}

export function itineraryListUrl(leadId?: string | null) {
  return leadId
    ? `/dashboard/itineraries?lead=${encodeURIComponent(leadId)}`
    : "/dashboard/itineraries";
}
