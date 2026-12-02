import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { seedInitialSuperAdmin } from "./seed-admin-helper";

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^"|"$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const prisma = new PrismaClient();

async function main() {
  console.log("🔐 Running initial SUPER_ADMIN seed...");
  const result = await seedInitialSuperAdmin(prisma, { requireEnv: true });

  if (result.created) {
    console.log(`✅ Created initial SUPER_ADMIN account for ${result.email}`);
  } else {
    console.log(`ℹ️  Skipped: ${result.skippedReason}`);
  }
}

main()
  .catch((err) => {
    console.error("❌ Super Admin seed failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
