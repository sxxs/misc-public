// Writes the import map, the ?v= values and the precache list from the file tree.
// node tools/stamp.mjs          rewrite index.html, the legal pages, sw.js and manifest.json
// node tools/stamp.mjs --check  fail if they are out of date
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(join(root, f), 'utf8');
const version = read('js/shared/const.js').match(/VERSION = '([^']+)'/)[1];

const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (
  e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));
// The gallery belongs to the review page gallery.html, not to the game.
const modules = walk('js').filter((f) => f !== 'js/art/gallery.js').sort();

const between = (text, start, end, body, file) => {
  const a = text.indexOf(start), b = text.indexOf(end);
  if (a < 0 || b < a) throw new Error(`markers missing in ${file}`);
  return `${text.slice(0, a + start.length)}\n${body}\n${text.slice(b)}`;
};

const map = JSON.stringify({ imports: Object.fromEntries(modules.map((f) => [`./${f}`, `./${f}?v=${version}`])) }, null, 1);
let html = between(read('index.html'), '<!-- importmap:start -->', '<!-- importmap:end -->', `<script type="importmap">\n${map}\n</script>`, 'index.html');
html = html.replace(/((?:src|href)="(?:\.\/)?[^":]+)\?v=[^"]*"/g, `$1?v=${version}"`);

const files = [
  './', './index.html', `./manifest.json?v=${version}`, `./icon-192.png?v=${version}`, `./icon-512.png?v=${version}`, `./apple-touch-icon.png?v=${version}`, `./style.css?v=${version}`, `./umzug.js?v=${version}`,
  ...modules.map((f) => `./${f}?v=${version}`),
];
let sw = between(read('sw.js'), '// version:start', '// version:end', `const VERSION = '${version}';`, 'sw.js');
sw = between(sw, '// files:start', '// files:end', `const FILES = [\n${files.map((f) => `  '${f}',`).join('\n')}\n];`, 'sw.js');

// the two legal pages share the version and take the same way from the old address
const legal = Object.fromEntries(['impressum.html', 'datenschutz.html'].map((f) => [f, read(f).replace(/((?:src|href)="[^":]+)\?v=[^"]*"/g, `$1?v=${version}"`)]));

const missing = files.map((f) => f.split('?')[0]).filter((f) => f !== './' && !existsSync(join(root, f)));
if (missing.length) { console.error('missing files:', missing.join(', ')); process.exit(1); }

const manifest = read('manifest.json').replace(/("src": "[^"?]+)(\?v=[^"]*)?"/g, `$1?v=${version}"`);

const out = { 'index.html': html, 'sw.js': sw, 'manifest.json': manifest, ...legal };
if (process.argv.includes('--check')) {
  const stale = Object.keys(out).filter((f) => out[f] !== read(f));
  if (stale.length) { console.error(`out of date, run node tools/stamp.mjs: ${stale.join(', ')}`); process.exit(1); }
  console.log(`ok: ${modules.length} modules, version ${version}`);
} else {
  for (const [f, text] of Object.entries(out)) writeFileSync(join(root, f), text);
  console.log(`stamped ${modules.length} modules, version ${version} (${relative(process.cwd(), root) || '.'})`);
}
