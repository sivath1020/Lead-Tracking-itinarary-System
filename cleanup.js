const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.user.updateMany({
    where: { email: "" },
    data: { email: null }
  });
  console.log(`Updated ${result.count} users with empty emails to null`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
