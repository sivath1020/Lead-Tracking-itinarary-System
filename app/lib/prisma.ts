import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = global as unknown as {
  prisma?: { client: PrismaClient; schema: string };
};

const schema = JSON.stringify(Prisma.dmmf.datamodel);
const cached = globalForPrisma.prisma;
export const prisma = cached?.schema === schema ? cached.client : new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = { client: prisma, schema };
