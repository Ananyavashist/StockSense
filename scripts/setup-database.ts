import { existsSync, readFileSync } from "fs";
import { databaseUrl } from "../lib/db";
import { readyStore } from "../lib/store";

loadEnv(".env.local");
loadEnv(".env");

if (!databaseUrl()) {
  console.error("Set DATABASE_URL or POSTGRES_URL.");
  console.error("On Vercel, add the Neon integration. It provides DATABASE_URL.");
  process.exit(1);
}

await readyStore();
console.log("Neon is ready with products, carts, and orders.");

function loadEnv(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}
