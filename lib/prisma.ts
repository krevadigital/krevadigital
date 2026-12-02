import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Normalizes PostgreSQL connection parameters for Prisma 6 in both local
 * development and Vercel serverless production.
 *
 * - For pooled Neon endpoints (`-pooler`), enables PgBouncer transaction mode,
 *   caps the per-instance pool size (`connection_limit=5`) to avoid holding
 *   excessive idle sockets (Prisma otherwise defaults to `cpus * 2 + 1`, e.g. 29)
 *   and exhausting PgBouncer/serverless connections, and sets `pool_timeout=20`
 *   plus `connect_timeout=15` to tolerate Neon autosuspend cold starts.
 */
function resolveDatasourceUrl(): string | undefined {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) return undefined;

  try {
    const parsed = new URL(rawUrl);
    const isPooler = parsed.hostname.includes("-pooler");
    const isLocalhost =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";

    if (isPooler) {
      if (!parsed.searchParams.has("pgbouncer")) {
        parsed.searchParams.set("pgbouncer", "true");
      }
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set("connection_limit", "5");
      }
    } else if (!isLocalhost && !parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", "5");
    }

    if (!parsed.searchParams.has("connect_timeout")) {
      parsed.searchParams.set("connect_timeout", "15");
    }
    if (!parsed.searchParams.has("pool_timeout")) {
      parsed.searchParams.set("pool_timeout", "20");
    }

    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const datasourceUrl = resolveDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  });

globalForPrisma.prisma = prisma;
