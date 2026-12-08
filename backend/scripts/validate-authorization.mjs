import fs from "node:fs";
import { spawnSync } from "node:child_process";

const routePath = "src/routes/public.routes.ts";
const authPath = "src/routes/auth.routes.ts";
const middlewarePath = "src/middlewares/auth.middleware.ts";
const typePath = "src/types/express.d.ts";
const failures = [];

for (const path of [routePath, authPath, middlewarePath, typePath]) {
  if (!fs.existsSync(path)) failures.push(`File tidak ditemukan: ${path}`);
}
if (failures.length) {
  console.error("AUTHORIZATION VALIDATION: FAIL");
  failures.forEach((item) => console.error(`- ${item}`));
  process.exit(1);
}

const routes = fs.readFileSync(routePath, "utf8");
const auth = fs.readFileSync(authPath, "utf8");
const middleware = fs.readFileSync(middlewarePath, "utf8");
const expressTypes = fs.readFileSync(typePath, "utf8");

const routePattern = /publicRouter\.(get|post|put|patch|delete)\(["'](\/(?:admin|user)\/[^"']*)["'],\s*([^\n]*)/g;
let match;
let adminCount = 0;
let userCount = 0;
while ((match = routePattern.exec(routes)) !== null) {
  const [, method, path, middlewareList] = match;
  const expectedRole = path.startsWith("/admin/") ? "SUPER_ADMIN" : "USER";
  if (expectedRole === "SUPER_ADMIN") adminCount++;
  else userCount++;
  if (!middlewareList.includes("requireAuth") || !middlewareList.includes(`requireRole("${expectedRole}")`)) {
    failures.push(`${method.toUpperCase()} ${path}: harus memakai requireAuth + requireRole("${expectedRole}")`);
  }
}
if (!adminCount) failures.push("Tidak menemukan route admin untuk diperiksa.");
if (!userCount) failures.push("Tidak menemukan route user untuk diperiksa.");

const registerStart = auth.indexOf('authRouter.post("/register"');
const registerEnd = auth.indexOf("// ==========================================", registerStart + 1);
const registerBlock = registerStart >= 0 ? auth.slice(registerStart, registerEnd > registerStart ? registerEnd : undefined) : "";
if (!registerBlock.includes('where: { name: "USER" }') || !registerBlock.includes("roleId: userRole.id")) {
  failures.push("Registrasi tidak terbukti menetapkan role USER dari database.");
}
if (/role\s*:\s*req\.body|roleId\s*:\s*req\.body/i.test(registerBlock)) {
  failures.push("Registrasi berpotensi menerima role dari request body.");
}
if (!middleware.includes("jwt.verify") || !middleware.includes("prisma.user.findUnique") || !middleware.includes("req.user")) {
  failures.push("Middleware belum menunjukkan verifikasi JWT dan lookup pengguna/role database.");
}
if (!expressTypes.includes("userId: number") || !expressTypes.includes("role: AppRole")) {
  failures.push("Deklarasi tipe Express Request tidak sesuai kontrak authorization.");
}

if (failures.length) {
  console.error("AUTHORIZATION STATIC AUDIT: FAIL");
  failures.forEach((item) => console.error(`- ${item}`));
  process.exit(1);
}
console.log("AUTHORIZATION STATIC AUDIT: PASS");
console.log(`Protected routes: ADMIN=${adminCount}, USER=${userCount}`);
console.log("Registration role enforcement: PASS (role USER dari database)");
console.log("JWT/database role middleware: PASS (static contract)");

console.log("\nRunning TypeScript build...");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const build = spawnSync(npm, ["run", "build"], { stdio: "inherit", shell: process.platform === "win32" });
if (build.status !== 0) {
  console.error("TYPESCRIPT BUILD: FAIL");
  process.exit(build.status ?? 1);
}
console.log("TYPESCRIPT BUILD: PASS");
console.log("\nINTEGRATED AUTHORIZATION CHECK: PASS");
