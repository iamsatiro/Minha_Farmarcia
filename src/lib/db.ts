import "server-only";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaPragmasApplied?: boolean;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function ensureSqlitePragmas(): Promise<void> {
  if (globalForPrisma.prismaPragmasApplied) return;
  try {
    await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
    await prisma.$executeRawUnsafe("PRAGMA busy_timeout = 5000;");
    await prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON;");
    globalForPrisma.prismaPragmasApplied = true;
  } catch {
    // Allow callers (e.g. /api/health) to surface connection failures explicitly
  }
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await ensureSqlitePragmas();
    await prisma.$queryRawUnsafe("SELECT 1;");
    await prisma.appConfig.count();
    return true;
  } catch {
    return false;
  }
}
