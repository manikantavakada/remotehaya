import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '../..');
process.chdir(root);
const env = { ...process.env, ADMIN_BASE_PATH: '/admin', NEXT_TELEMETRY_DISABLED: '1' };
const run = (args) => execFileSync('pnpm', args, { cwd: root, env, stdio: 'inherit' });
const linker = execFileSync('pnpm', ['config', 'get', 'node-linker'], {
  cwd: root,
  env,
  encoding: 'utf8',
}).trim();
if (linker !== 'hoisted') throw new Error('Hostinger requires NPM_CONFIG_NODE_LINKER=hoisted');

run(['db:generate']);
if (process.env.SKIP_DB_SYNC !== 'true') {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for deployment');
  // db push refuses destructive changes; never use --accept-data-loss here.
  run(['--filter', '@remotehaya/api', 'exec', 'prisma', 'db', 'push', '--skip-generate']);
}
run(['exec', 'turbo', 'run', 'build', '--concurrency=1', '--env-mode=loose']);

const output = resolve(root, 'dist');
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

for (const app of ['web', 'admin']) {
  const source = resolve(root, 'apps', app);
  const target = resolve(output, app);
  cpSync(resolve(source, '.next/standalone'), target, {
    recursive: true,
    dereference: true,
  });
  cpSync(resolve(source, '.next/static'), resolve(target, 'apps', app, '.next/static'), {
    recursive: true,
  });
  if (existsSync(resolve(source, 'public'))) {
    cpSync(resolve(source, 'public'), resolve(target, 'apps', app, 'public'), { recursive: true });
  }
}

run(['--filter', '@remotehaya/api', 'deploy', '--legacy', '--prod', resolve(output, 'api')]);
// Legacy deploy leaves unused aliases to other workspace apps in its virtual store.
const apiDependencies = JSON.parse(
  readFileSync(resolve(root, 'apps/api/package.json'), 'utf8'),
).dependencies;
const aliases = resolve(output, 'api/node_modules/.pnpm/node_modules/@remotehaya');
for (const name of existsSync(aliases) ? readdirSync(aliases) : []) {
  if (!apiDependencies[`@remotehaya/${name}`]) rmSync(resolve(aliases, name), { force: true });
}
// pnpm deploy doesn't include Prisma's generated files from the install store.
const sourceRequire = createRequire(resolve(root, 'apps/api/package.json'));
const targetRequire = createRequire(resolve(output, 'api/package.json'));
const sourceClient = dirname(realpathSync(sourceRequire.resolve('@prisma/client')));
const targetClient = dirname(realpathSync(targetRequire.resolve('@prisma/client')));
cpSync(resolve(sourceClient, '../../.prisma'), resolve(targetClient, '../../.prisma'), {
  recursive: true,
});
cpSync(resolve(root, 'infra/hostinger/server.cjs'), resolve(output, 'server.cjs'));
writeFileSync(
  resolve(output, 'package.json'),
  JSON.stringify({ private: true, scripts: { start: 'node server.cjs' } }),
);
// Publishing moves this directory: every dependency link must stay inside it.
function verifyLinks(directory) {
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    const file = resolve(directory, item.name);
    if (item.isSymbolicLink()) {
      const target = realpathSync(file);
      if (!target.startsWith(output + sep))
        throw new Error(`Non-portable dependency link: ${file}`);
    } else if (item.isDirectory()) {
      verifyLinks(file);
    }
  }
}
verifyLinks(output);
console.log('Hostinger runtime prepared in dist/');
