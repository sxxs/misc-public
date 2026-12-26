// Bundles film/record.js with the used parts of three.js for the page.
//   npm i --no-save three@0.188.0 esbuild && node tools/film.mjs
import { buildSync } from 'esbuild'

buildSync({
  entryPoints: ['film/record.js'],
  absWorkingDir: new URL('../', import.meta.url).pathname,
  outfile: 'lib/notefilm.min.js',
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  legalComments: 'none',
  banner: { js: '/* film/record.js with three.js 0.188.0, Copyright 2010-2026 three.js authors, MIT License, see three-LICENSE.txt */' },
})
