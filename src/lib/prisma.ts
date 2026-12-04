import { PrismaClient } from "@prisma/client";
import net from "net";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  dbReachableCache?: { value: boolean; expiresAt: number };
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Vérifie en < 200 ms si PostgreSQL est joignable (résultat mis en cache 30s)
 * afin d'éviter toute attente de timeout Prisma lorsque la base locale est arrêtée.
 */
export async function isDatabaseReachable(): Promise<boolean> {
  const now = Date.now();
  if (
    globalForPrisma.dbReachableCache &&
    globalForPrisma.dbReachableCache.expiresAt > now
  ) {
    return globalForPrisma.dbReachableCache.value;
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    globalForPrisma.dbReachableCache = { value: false, expiresAt: now + 30_000 };
    return false;
  }

  try {
    const parsed = new URL(dbUrl);
    const host = parsed.hostname || "localhost";
    const port = Number(parsed.port || 5432);

    const reachable = await new Promise<boolean>((resolve) => {
      const socket = net.createConnection({ host, port });
      const timer = setTimeout(() => {
        socket.destroy();
        resolve(false);
      }, 200);

      socket.once("connect", () => {
        clearTimeout(timer);
        socket.end();
        resolve(true);
      });
      socket.once("error", () => {
        clearTimeout(timer);
        socket.destroy();
        resolve(false);
      });
    });

    globalForPrisma.dbReachableCache = {
      value: reachable,
      expiresAt: now + 30_000,
    };
    return reachable;
  } catch {
    globalForPrisma.dbReachableCache = { value: false, expiresAt: now + 30_000 };
    return false;
  }
}
