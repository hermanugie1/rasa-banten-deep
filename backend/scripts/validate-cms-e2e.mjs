import "dotenv/config";
import { Client } from "pg";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";

const API = process.env.CMS_TEST_API_URL || "http://localhost:5000";
const DATABASE_URL = process.env.DATABASE_URL;
const PREFIX = `__CMS_E2E_${Date.now()}_${randomUUID().slice(0, 8)}`;
const PASSWORD = `Tmp-${randomUUID()}-Aa9!`;
const results = [];
const created = { userIds: [], menuIds: [], pageIds: [] };
let db;

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}
function assertStatus(name, response, expected) {
  const ok = response.status === expected;
  record(name, ok, `HTTP ${response.status}; expected ${expected}`);
  if (!ok) throw new Error(`${name}: expected HTTP ${expected}, received ${response.status}`);
}
async function request(path, { method = "GET", cookie, body } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  return fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
}
async function login(email) {
  const response = await request("/api/auth/login", {
    method: "POST",
    body: { email, password: PASSWORD },
  });
  if (response.status !== 200) {
    const detail = await response.text();
    throw new Error(`Login ${email} gagal: HTTP ${response.status} ${detail.slice(0, 300)}`);
  }
  const setCookies = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie") || ""];
  const cookieLine = setCookies.find((v) => /(?:^|;\s*)token=/.test(v)) || "";
  const match = cookieLine.match(/(?:^|;\s*)token=([^;]+)/);
  if (!match) throw new Error("Login berhasil tetapi cookie token tidak ditemukan.");
  return `token=${match[1]}`;
}
async function createTestUser(roleName, suffix) {
  const role = await db.query('SELECT id FROM roles WHERE name = $1 LIMIT 1', [roleName]);
  if (!role.rowCount) throw new Error(`Role ${roleName} tidak ditemukan pada database lokal.`);
  const email = `${PREFIX.toLowerCase()}_${suffix}@example.invalid`;
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const inserted = await db.query(
    'INSERT INTO users (name, email, password_hash, role_id, created_at, updated_at) VALUES ($1,$2,$3,$4,NOW(),NOW()) RETURNING id',
    [`CMS E2E ${suffix}`, email, passwordHash, role.rows[0].id],
  );
  const id = inserted.rows[0].id;
  created.userIds.push(id);
  return email;
}
async function main() {
  console.log("RASA BANTEN DEEP — CMS INTEGRATED E2E VALIDATION");
  console.log(`API target: ${API}`);

  if (!DATABASE_URL) throw new Error("DATABASE_URL tidak tersedia. Pastikan .env lokal backend sudah dikonfigurasi.");
  const dbUrl = new URL(DATABASE_URL);
  if (dbUrl.hostname !== "127.0.0.1" || dbUrl.port !== "5435" || dbUrl.pathname !== "/rasa_banten_deep_validation") {
    throw new Error("SAFETY STOP: test hanya boleh berjalan pada 127.0.0.1:5435/rasa_banten_deep_validation. Tidak ada data yang diubah.");
  }
  if (new URL(API).hostname !== "localhost" || new URL(API).port !== "5000") {
    throw new Error("SAFETY STOP: API target harus localhost:5000.");
  }
  record("Safety gate database lokal", true, "127.0.0.1:5435/rasa_banten_deep_validation");
  record("Safety gate API lokal", true, API);

  console.log("\\n[1/3] Static CMS role-guard audit");
  const guard = spawnSync(process.execPath, ["scripts/validate-cms-role-guard.mjs"], { stdio: "inherit" });
  if (guard.status !== 0) throw new Error("Static CMS role-guard audit gagal.");
  console.log("\\n[2/3] TypeScript validation");
  const tsc = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "--noEmit"], { stdio: "inherit" });
  if (tsc.status !== 0) throw new Error("TypeScript validation gagal.");

  console.log("\\n[3/3] Runtime API + database E2E");
  db = new Client({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 });
  await db.connect();
  await db.query("SELECT 1");
  record("Koneksi database lokal", true);

  const health = await request("/api/health");
  assertStatus("Backend health", health, 200);

  const userEmail = await createTestUser("USER", "user");
  const adminEmail = await createTestUser("SUPER_ADMIN", "admin");
  const userCookie = await login(userEmail);
  const adminCookie = await login(adminEmail);
  record("Authentication USER dan SUPER_ADMIN", true, "login dan cookie token berhasil");

  // Semua endpoint tulis harus menolak request tanpa autentikasi dan role USER.
  const writes = [
    { name: "POST Menu", path: "/api/admin/menus", method: "POST", body: { label: `${PREFIX} menu`, path: `/e2e/${PREFIX}`, order: 999999 } },
    { name: "DELETE Menu", path: "/api/admin/menus/2147483000", method: "DELETE" },
    { name: "POST Page", path: "/api/admin/pages", method: "POST", body: { title: `${PREFIX} page`, slug: `${PREFIX.toLowerCase()}-page`, content: "CMS E2E temporary page" } },
    { name: "PUT Page", path: "/api/admin/pages/2147483000", method: "PUT", body: { title: "No access", slug: `${PREFIX.toLowerCase()}-no-access`, content: "No access" } },
    { name: "DELETE Page", path: "/api/admin/pages/2147483000", method: "DELETE" },
  ];
  for (const op of writes) {
    const unauth = await request(op.path, { method: op.method, body: op.body });
    assertStatus(`Authorization tanpa login — ${op.name}`, unauth, 401);
    const user = await request(op.path, { method: op.method, cookie: userCookie, body: op.body });
    assertStatus(`Authorization USER ditolak — ${op.name}`, user, 403);
  }

  // Public GET tetap dapat diakses tanpa login.
  const menusPublic = await request("/api/menus");
  assertStatus("Public GET Menu tanpa login", menusPublic, 200);
  const pagesPublic = await request("/api/pages");
  assertStatus("Public GET Pages tanpa login", pagesPublic, 200);

  // Menu: create, read, delete (source API tidak menyediakan PUT menu).
  const menuBody = {
    label: `${PREFIX} menu`,
    destinationType: "CUSTOM_URL",
    customUrl: `/e2e/${PREFIX.toLowerCase()}`,
    interactionType: "NAVIGATE",
    order: 999999,
    isActive: true,
  };
  const menuCreate = await request("/api/admin/menus", { method: "POST", cookie: adminCookie, body: menuBody });
  assertStatus("SUPER_ADMIN create Menu", menuCreate, 201);
  const menu = await menuCreate.json();
  if (!menu?.id) throw new Error("Create Menu tidak mengembalikan ID.");
  created.menuIds.push(menu.id);
  const menuList = await request("/api/menus");
  assertStatus("Read Menu setelah create", menuList, 200);
  const menuRows = await menuList.json();
  record("Menu baru tampil pada endpoint publik", Array.isArray(menuRows) && menuRows.some((x) => x.id === menu.id));
  const menuDelete = await request(`/api/admin/menus/${menu.id}`, { method: "DELETE", cookie: adminCookie });
  assertStatus("SUPER_ADMIN delete Menu", menuDelete, 200);
  created.menuIds = created.menuIds.filter((id) => id !== menu.id);

  // Pages: create, read by slug, update, read updated slug, delete.
  const slugBase = PREFIX.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const slug1 = `${slugBase}-page`;
  const slug2 = `${slugBase}-page-updated`;
  const pageCreate = await request("/api/admin/pages", {
    method: "POST", cookie: adminCookie,
    body: { title: `${PREFIX} Page`, slug: slug1, content: "CMS E2E content v1", status: "PUBLISHED" },
  });
  assertStatus("SUPER_ADMIN create Page", pageCreate, 201);
  const page = await pageCreate.json();
  if (!page?.id) throw new Error("Create Page tidak mengembalikan ID.");
  created.pageIds.push(page.id);
  const pageRead = await request(`/api/pages/${encodeURIComponent(slug1)}`);
  assertStatus("Public read Page by slug", pageRead, 200);
  const pageReadData = await pageRead.json();
  record("Isi Page hasil create sesuai", pageReadData?.content === "CMS E2E content v1");
  const pageUpdate = await request(`/api/admin/pages/${page.id}`, {
    method: "PUT", cookie: adminCookie,
    body: { title: `${PREFIX} Page Updated`, slug: slug2, content: "CMS E2E content v2" },
  });
  assertStatus("SUPER_ADMIN update Page", pageUpdate, 200);
  const updatedRead = await request(`/api/pages/${encodeURIComponent(slug2)}`);
  assertStatus("Public read Page setelah update", updatedRead, 200);
  const updatedData = await updatedRead.json();
  record("Isi Page hasil update sesuai", updatedData?.content === "CMS E2E content v2");
  const pageDelete = await request(`/api/admin/pages/${page.id}`, { method: "DELETE", cookie: adminCookie });
  assertStatus("SUPER_ADMIN delete Page", pageDelete, 200);
  created.pageIds = created.pageIds.filter((id) => id !== page.id);

  console.log("\nCMS INTEGRATED E2E VALIDATION: PASS");
}
async function cleanup() {
  if (!db) return;
  // Hanya hapus record dengan ID yang dibuat oleh run ini.
  for (const id of created.pageIds) await db.query("DELETE FROM \"Page\" WHERE id = $1", [id]).catch(() => {});
  for (const id of created.menuIds) await db.query('DELETE FROM "MenuItem" WHERE id = $1', [id]).catch(() => {});
  for (const id of created.userIds) await db.query("DELETE FROM users WHERE id = $1", [id]).catch(() => {});
  await db.end().catch(() => {});
}
main().catch((error) => {
  console.error(`\nCMS INTEGRATED E2E VALIDATION: FAIL\n${error.message}`);
  process.exitCode = 1;
}).finally(cleanup);
