const { execSync } = require("child_process");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const GOA_LOCATIONS = [
  {
    name: "Goa",
    parent: null,
    description: "Goa coastal holiday destination covering North Goa and South Goa.",
  },
  {
    name: "North Goa",
    parent: "Goa",
    description: "North Goa beaches, forts, and vibrant coastal stays.",
  },
  {
    name: "South Goa",
    parent: "Goa",
    description: "South Goa heritage churches, waterfalls, and serene beaches.",
  },
];

const GOA_HOTELS = [
  {
    name: "Vagator Downtown by WS",
    location: "North Goa",
    hotelCategory: "3 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 3500,
    seasonalPrice: 6000,
    description:
      "Vagator, Goa | CP Plan | Extra Person: ₹1,000 (with mattress) | Peak Dec 22–28: ₹6,000, Dec 29–Jan 1: ₹8,000",
  },
  {
    name: "Casa Pearl by WS",
    location: "North Goa",
    hotelCategory: "3 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 3800,
    seasonalPrice: 5000,
    description:
      "Calangute, Goa | CP Plan | Extra Person: ₹1,000 (with mattress) | Peak Dec 22–28: ₹5,000, Dec 29–Jan 1: ₹7,499",
  },
  {
    name: "WS Grand Resort by WS",
    location: "North Goa",
    hotelCategory: "3 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 3000,
    seasonalPrice: 6000,
    description:
      "Sangolda, Goa | CP Plan | Extra Person: ₹800 (with mattress) | 1 BHK Peak: ₹6,000–₹8,000, 2 BHK: ₹7,499–₹10,000, 3 BHK: ₹9,000–₹12,000",
  },
  {
    name: "WS Beach Resort & Spa",
    location: "North Goa",
    hotelCategory: "3 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 3000,
    seasonalPrice: 4500,
    description:
      "Calangute, Goa | CP Plan | Extra Person: ₹800 (with mattress) | Peak Dec 22–28: ₹4,500, Dec 29–Jan 1: ₹6,500",
  },
  {
    name: "Resort Village Royale by WS",
    location: "North Goa",
    hotelCategory: "3 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 1900,
    seasonalPrice: 4000,
    description:
      "Calangute, Goa | CP Plan | Extra Person: ₹600 (with mattress) | Peak Dec 22–28: ₹4,000, Dec 29–Jan 1: ₹6,000",
  },
  {
    name: "Goveia Grand by WS",
    location: "North Goa",
    hotelCategory: "3 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 2200,
    seasonalPrice: 4000,
    description:
      "Candolim, Goa | CP Plan | Extra Person: ₹700 (with mattress) | Peak Dec 22–28: ₹4,000, Dec 29–Jan 1: ₹6,500",
  },
  {
    name: "Grand Sukhmantra by WS",
    location: "North Goa",
    hotelCategory: "3 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 3500,
    seasonalPrice: 6000,
    description:
      "Candolim, Goa | CPAI Plan | Peak Dec 22–28: ₹6,000, Dec 29–Jan 1: ₹8,000",
  },
  {
    name: "Ocean Front by WS",
    location: "North Goa",
    hotelCategory: "4 Star",
    bedSharing: "2 Bed Sharing",
    offSeasonPrice: 5500,
    seasonalPrice: 8500,
    description:
      "Beachside, Goa | Regular CPAI: ₹5,500 / MAPAI: ₹7,000 (Extra Person: ₹1,200) | Peak Dec 22–Jan 2 CPAI: ₹8,500 / MAPAI: ₹10,000 (Extra Person: ₹1,500)",
  },
];

const GOA_SIGHTSEEING = [
  {
    name: "Baga & Calangute Beach",
    location: "North Goa",
    description:
      "Enjoy water sports, beach shacks, and vibrant nightlife at Baga and Calangute Beach.",
  },
  {
    name: "Fort Aguada & Sinquerim Beach",
    location: "North Goa",
    description:
      "Visit the 17th-century Portuguese Fort Aguada overlooking Sinquerim Beach and the Arabian Sea.",
  },
  {
    name: "Anjuna & Vagator Beach",
    location: "North Goa",
    description:
      "Explore Chapora Fort, Vagator cliff views, and the iconic Anjuna Beach.",
  },
  {
    name: "Basilica of Bom Jesus & Se Cathedral",
    location: "South Goa",
    description: "Visit the UNESCO World Heritage churches of Old Goa.",
  },
  {
    name: "Dudhsagar Waterfalls",
    location: "South Goa",
    description:
      "Visit the majestic four-tiered Dudhsagar Waterfalls (explore by own via jeep/Collem) amidst lush Western Ghats forest.",
  },
  {
    name: "Colva & Palolem Beach",
    location: "South Goa",
    description:
      "Relax along the serene white sands of Colva and Palolem Beach in South Goa.",
  },
  {
    name: "Dona Paula & Miramar Beach",
    location: "South Goa",
    description:
      "Enjoy panoramic sunset views at Dona Paula viewpoint and Miramar Beach.",
  },
];

const VEHICLES = [
  {
    name: "Dzire",
    offSeasonPrice: 1800,
    seasonalPrice: 2200,
    description: "5 seats — 4 + 1 seater (AC)",
  },
  {
    name: "Ertiga",
    offSeasonPrice: 2200,
    seasonalPrice: 2600,
    description: "7 seats — 6 + 1 seater (AC)",
  },
  {
    name: "Innova",
    offSeasonPrice: 2500,
    seasonalPrice: 3000,
    description: "7 seats — 6 + 1 seater (AC)",
  },
  {
    name: "Innova Crysta",
    offSeasonPrice: 3000,
    seasonalPrice: 3500,
    description: "7 seats — 6 + 1 seater (AC)",
  },
  {
    name: "Tempo Traveller 14 Non-AC",
    offSeasonPrice: 3200,
    seasonalPrice: 3800,
    description: "14 seats — 13 + 1 seater (Non-AC)",
  },
  {
    name: "Tempo Traveller 14 AC",
    offSeasonPrice: 3500,
    seasonalPrice: 4200,
    description: "14 seats — 13 + 1 seater (AC)",
  },
];

async function upsertMasterData(prisma) {
  const locationMap = new Map();
  for (const locDef of GOA_LOCATIONS) {
    const parentId = locDef.parent ? locationMap.get(locDef.parent) || null : null;
    let loc = await prisma.itineraryMasterEntry.findFirst({
      where: { kind: "LOCATION", name: locDef.name },
    });
    if (loc) {
      loc = await prisma.itineraryMasterEntry.update({
        where: { id: loc.id },
        data: { locationId: parentId, description: locDef.description },
      });
    } else {
      loc = await prisma.itineraryMasterEntry.create({
        data: {
          kind: "LOCATION",
          name: locDef.name,
          locationId: parentId,
          description: locDef.description,
        },
      });
    }
    locationMap.set(locDef.name, loc.id);
  }

  for (const hotel of GOA_HOTELS) {
    const locationId = locationMap.get(hotel.location) || null;
    const existing = await prisma.itineraryMasterEntry.findFirst({
      where: { kind: "HOTEL", name: hotel.name },
    });
    if (existing) {
      await prisma.itineraryMasterEntry.update({
        where: { id: existing.id },
        data: {
          locationId,
          hotelCategory: hotel.hotelCategory,
          bedSharing: hotel.bedSharing,
          offSeasonPrice: hotel.offSeasonPrice,
          seasonalPrice: hotel.seasonalPrice,
          description: hotel.description,
        },
      });
    } else {
      await prisma.itineraryMasterEntry.create({
        data: {
          kind: "HOTEL",
          name: hotel.name,
          locationId,
          hotelCategory: hotel.hotelCategory,
          bedSharing: hotel.bedSharing,
          offSeasonPrice: hotel.offSeasonPrice,
          seasonalPrice: hotel.seasonalPrice,
          description: hotel.description,
        },
      });
    }
  }

  for (const sight of GOA_SIGHTSEEING) {
    const locationId = locationMap.get(sight.location) || null;
    const existing = await prisma.itineraryMasterEntry.findFirst({
      where: { kind: "SIGHTSEEING", name: sight.name },
    });
    if (!existing) {
      await prisma.itineraryMasterEntry.create({
        data: {
          kind: "SIGHTSEEING",
          name: sight.name,
          locationId,
          description: sight.description,
        },
      });
    }
  }

  for (const veh of VEHICLES) {
    const existing = await prisma.itineraryMasterEntry.findFirst({
      where: { kind: "TRANSPORT", name: veh.name },
    });
    if (existing) {
      await prisma.itineraryMasterEntry.update({
        where: { id: existing.id },
        data: {
          offSeasonPrice: veh.offSeasonPrice,
          seasonalPrice: veh.seasonalPrice,
          description: veh.description,
        },
      });
    } else {
      await prisma.itineraryMasterEntry.create({
        data: {
          kind: "TRANSPORT",
          name: veh.name,
          offSeasonPrice: veh.offSeasonPrice,
          seasonalPrice: veh.seasonalPrice,
          description: veh.description,
        },
      });
    }
  }

  console.log("[vercel-db-setup] Synced Goa locations, WS Hospitality hotels, sightseeing, and vehicles.");
}

async function main() {
  if (process.env.VERCEL !== "1") {
    return;
  }

  const dbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "";
  if (!dbUrl.startsWith("postgres")) {
    console.log("[vercel-db-setup] Skipping: DATABASE_URL is not PostgreSQL.");
    return;
  }

  console.log("[vercel-db-setup] Pushing Prisma schema to Neon PostgreSQL...");
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: dbUrl },
  });

  const prisma = new PrismaClient({
    datasources: { db: { url: dbUrl } },
  });

  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      let branch = await prisma.branch.findFirst({ where: { branch_name: "Coimbatore" } });
      if (!branch) {
        branch = await prisma.branch.create({ data: { branch_name: "Coimbatore" } });
      }

      const passwordHash = await bcrypt.hash("Admin@123", 10);
      await prisma.user.create({
        data: {
          employee_id: "admin",
          name: "System Admin",
          email: "admin@aspirecrm.test",
          phone: "9000000000",
          password_hash: passwordHash,
          role: "ADMIN",
          branch_id: branch.id,
          active: true,
        },
      });
      console.log("[vercel-db-setup] Seeded default ADMIN user (employee_id: admin).");
    } else {
      console.log(`[vercel-db-setup] Users already exist (${userCount}), skipping admin seed.`);
    }

    await upsertMasterData(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[vercel-db-setup] Failed:", err);
  process.exit(1);
});
