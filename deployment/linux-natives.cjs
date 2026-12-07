/**
 * After `npm ci` on a Linux server: installs the Linux builds of the native helpers the web build needs (rollup, esbuild,
 * lightningcss, sharp). package-lock.json is made on Windows and, because of an npm bug with optional dependencies
 * (https://github.com/npm/cli/issues/4828), lists only their Windows builds. Nothing is saved to package.json or the lockfile.
 * Run from the repository folder: `node deployment/linux-natives.cjs`. Does nothing on other systems.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

if (process.platform !== 'linux' || process.arch !== 'x64') process.exit(0);
const root = path.resolve(__dirname, '..');
const want = [];
for (const parent of ['rollup', 'esbuild', 'lightningcss', 'sharp']) {
  const file = path.join(root, 'node_modules', parent, 'package.json');
  if (!fs.existsSync(file)) continue;
  const optional = JSON.parse(fs.readFileSync(file, 'utf8')).optionalDependencies ?? {};
  for (const [name, version] of Object.entries(optional)) {
    if (!/linux-x64(-gnu)?$/.test(name)) continue;
    if (fs.existsSync(path.join(root, 'node_modules', name, 'package.json'))) continue;
    want.push(`${name}@${version.replace(/^[\^~]/, '')}`);
  }
}
if (!want.length) process.exit(0);
console.log(`Linux builds missing from the lockfile, installing: ${want.join(' ')}`);
const r = spawnSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', ...want], { cwd: root, stdio: 'inherit' });
process.exit(r.status ?? 1);
