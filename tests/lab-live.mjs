// Build a local, silent, self-contained playground from the tested scene settings.
// node tests/lab-live.mjs [output.html]
import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import assert from 'node:assert/strict'

const dest = process.argv[2] ?? '.cache/Mr. Stokes.html'
assert(dest.endsWith('.html'))
await mkdir(dirname(dest), { recursive: true })
const {outputFiles:[app]} = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { start } from './tests/lab-player.mjs'
      start()
    `,
  }, bundle: true, target: 'es2022', platform: 'browser',
  format: 'iife', write: false, minify: true, legalComments: 'inline',
  loader: {'.wgsl':'text','.webp':'dataurl','.bin':'binary'},
})
const html = await readFile('tests/lab-player.html','utf8')
await writeFile(dest,html.replace('/* PLAYER */',()=>app.text.replace(/<\/script/gi,'<\\/script')))
console.log(dest,app.contents.length)
