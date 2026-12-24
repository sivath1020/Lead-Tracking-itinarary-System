const { execSync } = require("child_process");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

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
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[vercel-db-setup] Failed:", err);
  process.exit(1);
});
