const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Starting Status Migration...");
  
  const updatedStatus = await prisma.lead.updateMany({
    where: { status: { in: ['NEW_LEAD', 'New Lead', 'NEW LEAD', 'new lead'] } },
    data: { status: 'NOT_STARTED' }
  });
  console.log(`Updated ${updatedStatus.count} leads to NOT_STARTED.`);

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
