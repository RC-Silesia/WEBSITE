const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname);
const digest = (data) => crypto.createHash('sha256').update(data).digest('hex');

// These are local script/style URLs owned by this package, not arbitrary HTML input.
let index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
index = index.replace(/((?:src|href)="\.\/)([^"?]+\.(?:js|css))(?:\?[^\"]*)?(")/g, (match, start, file, end) => {
  const resolved = path.resolve(root, file);
  if (!resolved.startsWith(root + path.sep) || !fs.existsSync(resolved)) throw new Error(`Unknown package asset: ${file}`);
  return `${start}${file}?v=${digest(fs.readFileSync(resolved)).slice(0, 12)}${end}`;
});
fs.writeFileSync(path.join(root, 'index.html'), index, 'utf8');

function files(dir, prefix = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) return files(path.join(dir, entry.name), relative + '/');
    if (relative === 'MANIFEST.json') return [];
    const bytes = fs.readFileSync(path.join(dir, entry.name));
    return [{ path: relative, bytes: bytes.length, sha256: digest(bytes) }];
  });
}
const manifest = {
  package: 'rc-silesia-expanded',
  release: { channel: 'staging-preview', id: 'secure-ui-20261212', baseline: '03a7fdd1232c', frontendStatus: 'migrated-preview' },
  scope: 'STAGING_PREVIEW / NOT_PRODUCTION_READY. Frontend migration only; not formal adoption or accessibility certification.',
  files: files(root).sort((a, b) => a.path.localeCompare(b.path))
};
fs.writeFileSync(path.join(root, 'MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ manifestFiles: manifest.files.length, assetVersioning: 'sha256-prefix' }));
