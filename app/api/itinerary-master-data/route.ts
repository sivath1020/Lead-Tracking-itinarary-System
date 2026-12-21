import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { MASTER_TYPES, masterEntryHasRates, type MasterType } from "@/app/lib/itineraryMasterData";

import { canManageMasterData, getMasterDataAccount, listMasterEntries, masterEntryInclude as include } from "@/app/lib/itineraryMasterDataServer";

export async function GET() {
  const account = await getMasterDataAccount();
  if (!account) return NextResponse.json({ error: "Sign in to view master data." }, { status: 401 });
  const entries = await listMasterEntries();
  return NextResponse.json({ entries, canManage: canManageMasterData(account.role) });
}

export async function POST(request: Request) {
  const account = await getMasterDataAccount();
  if (!account) return NextResponse.json({ error: "Sign in to manage master data." }, { status: 401 });
  if (!canManageMasterData(account.role)) return NextResponse.json({ error: "Admin access is required." }, { status: 403 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return invalid("Enter the entry details.");
  const { id, kind, name, locationId, hotelCategory, bedSharing, description, seasonalPrice, offSeasonPrice } = body as Record<string, unknown>;
  if (typeof kind !== "string" || !MASTER_TYPES.some((value) => value === kind) ||
      typeof name !== "string" || !name.trim() || name.trim().length > 160 ||
      typeof description !== "string" || description.trim().length > 1500 ||
      (id !== undefined && typeof id !== "string")) {
    return invalid("Choose a category and enter a name of up to 160 characters and a sentence of up to 1,500 characters.");
  }
  const category = kind as MasterType;
  const hasRates = masterEntryHasRates(category);
  const validPrice = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 &&
    value <= 100000000 && Math.abs(Math.round(value * 100) - value * 100) < 0.00001;
  if (hasRates && (!validPrice(seasonalPrice) || !validPrice(offSeasonPrice))) {
    return invalid("Enter valid seasonal and off-season prices in INR.");
  }
  const parent = typeof locationId === "string" && locationId ? locationId : null;
  if (category === "SIGHTSEEING" && !parent) return invalid("Select the location for this sightseeing stop.");
  if (parent && parent === id) return invalid("A location cannot be its own parent.");
  if (parent && !await prisma.itineraryMasterEntry.findFirst({
    where: { id: parent, kind: "LOCATION" }, select: { id: true },
  })) return invalid("Select an existing location.");

  const resolvedHotelCategory =
    category === "HOTEL" && typeof hotelCategory === "string" && hotelCategory.trim()
      ? hotelCategory.trim().slice(0, 100)
      : null;

  const resolvedBedSharing =
    category === "HOTEL" && typeof bedSharing === "string" && bedSharing.trim()
      ? bedSharing.trim().slice(0, 100)
      : null;

  const baseData = {
    kind: category,
    name: name.trim(),
    locationId: parent,
    description: description.trim(),
    seasonalPrice: hasRates ? Number(seasonalPrice) : null,
    offSeasonPrice: hasRates ? Number(offSeasonPrice) : null,
  };

  const fullData = {
    ...baseData,
    hotelCategory: resolvedHotelCategory,
  };

  try {
    if (typeof id === "string") {
      try {
        const updated = await prisma.itineraryMasterEntry.updateMany({ where: { id, kind: category }, data: fullData });
        if (!updated.count) return NextResponse.json({ error: "Entry no longer exists in this category." }, { status: 404 });
        if (category === "HOTEL") {
          await prisma.$executeRaw`UPDATE ItineraryMasterEntry SET bedSharing = ${resolvedBedSharing} WHERE id = ${id}`;
        }
        const entry = await prisma.itineraryMasterEntry.findUniqueOrThrow({ where: { id }, include });
        return NextResponse.json({ entry: { ...entry, bedSharing: resolvedBedSharing } });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (!msg.includes("hotelCategory")) throw err;
        const updated = await prisma.itineraryMasterEntry.updateMany({ where: { id, kind: category }, data: baseData });
        if (!updated.count) return NextResponse.json({ error: "Entry no longer exists in this category." }, { status: 404 });
        await prisma.$executeRaw`UPDATE ItineraryMasterEntry SET hotelCategory = ${resolvedHotelCategory}, bedSharing = ${resolvedBedSharing} WHERE id = ${id}`;
        const entry = await prisma.itineraryMasterEntry.findUniqueOrThrow({ where: { id }, include });
        return NextResponse.json({ entry: { ...entry, hotelCategory: resolvedHotelCategory, bedSharing: resolvedBedSharing } });
      }
    }

    try {
      const entry = await prisma.itineraryMasterEntry.create({ data: fullData, include });
      if (category === "HOTEL") {
        await prisma.$executeRaw`UPDATE ItineraryMasterEntry SET bedSharing = ${resolvedBedSharing} WHERE id = ${entry.id}`;
      }
      return NextResponse.json({ entry: { ...entry, bedSharing: resolvedBedSharing } }, { status: 201 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (!msg.includes("hotelCategory")) throw err;
      const entry = await prisma.itineraryMasterEntry.create({ data: baseData, include });
      await prisma.$executeRaw`UPDATE ItineraryMasterEntry SET hotelCategory = ${resolvedHotelCategory}, bedSharing = ${resolvedBedSharing} WHERE id = ${entry.id}`;
      return NextResponse.json({ entry: { ...entry, hotelCategory: resolvedHotelCategory, bedSharing: resolvedBedSharing } }, { status: 201 });
    }
  } catch (error) {
    console.error("Failed to save itinerary master entry:", error);
    const message = error instanceof Error ? error.message : "Failed to save entry.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function invalid(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}
