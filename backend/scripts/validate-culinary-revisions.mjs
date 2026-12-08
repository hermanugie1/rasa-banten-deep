import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const schema = fs.readFileSync(path.join(root, 'prisma/schema.prisma'), 'utf8');
const routes = fs.readFileSync(path.join(root, 'src/routes/public.routes.ts'), 'utf8');
const migration = path.join(root, 'prisma/migrations/20261207173000_add_culinary_revisions/migration.sql');
const checks = [
  ['Prisma CulinaryRevision model', /model CulinaryRevision\s*\{/.test(schema)],
  ['Revision JSON snapshot', /snapshot\s+Json/.test(schema)],
  ['Admin revision queue is SUPER_ADMIN protected', /get\("\/admin\/culinary-revisions",\s*requireAuth,\s*requireRole\("SUPER_ADMIN"\)/.test(routes)],
  ['User revision history is USER protected', /get\("\/user\/culinary-revisions",\s*requireAuth,\s*requireRole\("USER"\)/.test(routes)],
  ['Revision review is SUPER_ADMIN protected', /patch\("\/admin\/culinary-revisions\/:id\/review",\s*requireAuth,\s*requireRole\("SUPER_ADMIN"\)/.test(routes)],
  ['Published admin edit creates revision', /if \(currentItem\.status === "PUBLISHED"\)[\s\S]{0,500}culinaryRevision\.create/.test(routes)],
  ['Published user edit creates revision', /if \(currentItem\.status === "PUBLISHED"\)[\s\S]{0,500}culinaryRevision\.create/.test(routes.slice(routes.indexOf('UPDATE KULINER KHUSUS USER')))],
  ['Approval applies snapshot transactionally', /prisma\.\$transaction\(async \(tx\) => \{[\s\S]{0,2500}culinaryItem\.update/.test(routes)],
  ['Migration file exists', fs.existsSync(migration)],
  ['Superseded revisions cannot be applied', /REVISION_SUPERSEDED/.test(routes)],
  ['Public catalog still only queries PUBLISHED', /const where: any = \{ status: "PUBLISHED" \}/.test(routes)],
];
let failed = false;
for (const [label, pass] of checks) {
  process.stdout.write(`${pass ? 'PASS' : 'FAIL'} ${label}\n`);
  if (!pass) failed = true;
}
if (failed) process.exit(1);
process.stdout.write('\nCULINARY REVISION STATIC VALIDATION: PASS\n');
