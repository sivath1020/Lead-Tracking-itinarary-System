const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Starting Priority Migration...");
  
  const updatedHigh = await prisma.lead.updateMany({
    where: { priority: { in: ['HOT', 'Hot', 'hot'] } },
    data: { priority: 'HIGH' }
  });
  console.log(`Updated ${updatedHigh.count} HOT leads to HIGH.`);

  const updatedMedium = await prisma.lead.updateMany({
    where: { priority: { in: ['WARM', 'Warm', 'warm'] } },
    data: { priority: 'MEDIUM' }
  });
  console.log(`Updated ${updatedMedium.count} WARM leads to MEDIUM.`);

  const updatedLow = await prisma.lead.updateMany({
    where: { priority: { in: ['COLD', 'Cold', 'cold'] } },
    data: { priority: 'LOW' }
  });
  console.log(`Updated ${updatedLow.count} COLD leads to LOW.`);

  console.log("Migration complete.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
