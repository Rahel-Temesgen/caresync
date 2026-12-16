import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const schema = resolve(here, 'schema.prisma');
const migrations = resolve(here, 'migrations');
const initial = resolve(migrations, '20261210000000_init_mysql', 'migration.sql');
const cli = resolve(here, '..', 'node_modules', 'prisma', 'build', 'index.js');

if (!existsSync(cli)) throw new Error('Prisma CLI is missing. Run npm install in backend first.');
if (!existsSync(initial)) {
  const sql = execFileSync(process.execPath, [cli, 'migrate', 'diff', '--from-empty', '--to-schema-datamodel', schema, '--script'], { cwd: resolve(here, '..'), encoding: 'utf8' });
  mkdirSync(dirname(initial), { recursive: true });
  writeFileSync(initial, sql, 'utf8');
}
mkdirSync(migrations, { recursive: true });
writeFileSync(resolve(migrations, 'migration_lock.toml'), 'provider = "mysql"\n', 'utf8');
console.log(`Initial MySQL migration is ready at ${initial}`);
