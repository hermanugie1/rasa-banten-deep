import "dotenv/config";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const expected = { host: "127.0.0.1", port: "5435", database: "rasa_banten_deep_validation" };
let parsed;
try { parsed = new URL(process.env.DATABASE_URL ?? ""); }
catch { console.error("FAIL: DATABASE_URL tidak valid atau tidak tersedia."); process.exit(1); }
const actual = { host: parsed.hostname, port: parsed.port || "5432", database: parsed.pathname.replace(/^\//, "") };
if (actual.host !== expected.host || actual.port !== expected.port || actual.database !== expected.database) {
  console.error("FAIL: Safety gate database lokal. Target tidak sesuai.");
  console.error(`Diharapkan ${expected.host}:${expected.port}/${expected.database}; proses dihentikan.`);
  process.exit(1);
}
console.log("PASS Safety gate: hanya database validasi lokal yang diizinkan.");

const steps = [
  ["Prisma migrate deploy", ["node_modules/prisma/build/index.js", "migrate", "deploy"]],
  ["Prisma migrate status", ["node_modules/prisma/build/index.js", "migrate", "status"]],
  ["Seed lokal", ["node_modules/tsx/dist/cli.mjs", "prisma/seed.ts"]],
  ["CMS integrated E2E", ["scripts/validate-cms-e2e.mjs"]],
];
for (const [label, args] of steps) {
  const entry = resolve(args[0]);
  if (!existsSync(entry)) { console.error(`FAIL ${label}: file ${args[0]} tidak ditemukan.`); process.exit(1); }
  console.log(`\n=== ${label} ===`);
  const result = spawnSync(process.execPath, [entry, ...args.slice(1)], { stdio: "inherit", env: process.env });
  if (result.error || result.status !== 0) {
    console.error(`\nFAIL ${label}; proses dihentikan, langkah berikutnya tidak dijalankan.`);
    process.exit(result.status ?? 1);
  }
  console.log(`PASS ${label}`);
}
console.log("\nRASA BANTEN DEEP — SCHEMA RECONCILIATION + SEED + E2E: PASS");
