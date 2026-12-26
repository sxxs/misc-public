// Writes one version into every reference between the files of the page, so
// that a browser never mixes old and new modules from its cache.
//   node tools/stamp.mjs 5         new version
//   node tools/stamp.mjs --check   all references carry the same version
import fs from 'node:fs'

const dir = new URL('../', import.meta.url)
const files = fs.readdirSync(dir).filter((f) => /\.(js|html)$/.test(f))
const link = /((?:from |import |import\(|Worker\(|addModule\(|src=|href=)['"](?:\.\/)?[\w/.-]+\.(?:js|css))(?:\?v=(\d+))?(?=['"])/g
const wanted = process.argv[2]

if (wanted === '--check') {
  const found = new Map()
  for (const f of files)
    for (const m of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(link)) {
      const v = m[2] ?? 'none'
      found.set(v, [...(found.get(v) ?? []), f + ': ' + m[1]])
    }
  if (found.size !== 1 || found.has('none')) {
    console.error('Versions differ:', Object.fromEntries(found))
    process.exit(1)
  }
  console.log('version', [...found.keys()][0])
} else if (/^\d+$/.test(wanted ?? '')) {
  for (const f of files) {
    const url = new URL(f, dir)
    const text = fs.readFileSync(url, 'utf8')
    const next = text.replace(link, (_, start) => start + '?v=' + wanted)
    if (next !== text) fs.writeFileSync(url, next)
  }
} else {
  console.error('Usage: node tools/stamp.mjs <version> | --check')
  process.exit(1)
}
