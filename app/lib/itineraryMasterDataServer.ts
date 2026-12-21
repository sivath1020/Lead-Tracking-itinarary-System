import { cookies } from "next/headers";
import { decrypt } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import type { MasterType } from "@/app/lib/itineraryMasterData";

export const masterEntryInclude = { location: { select: { name: true } } } as const;

export async function getMasterDataAccount() {
  const session = await decrypt((await cookies()).get("session")?.value);
  if (!session) return null;
  return prisma.user.findFirst({
    where: { id: session.id, active: true },
    select: { role: true },
  });
}

export function canManageMasterData(role: string) {
  return Boolean(role);
}

export async function listMasterEntries() {
  const [entries, bedRows] = await Promise.all([
    prisma.itineraryMasterEntry.findMany({
      include: masterEntryInclude, orderBy: [{ kind: "asc" }, { name: "asc" }],
    }),
    prisma.$queryRaw<Array<{ id: string; bedSharing: string | null }>>`SELECT id, bedSharing FROM ItineraryMasterEntry`.catch(() => []),
  ]);
  const bedMap = new Map(bedRows.map((row) => [row.id, row.bedSharing]));
  return entries.map((entry) => ({
    ...entry,
    kind: entry.kind as MasterType,
    bedSharing: bedMap.get(entry.id) ?? null,
  }));
}
