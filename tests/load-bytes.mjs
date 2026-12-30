// node tests/load-bytes.mjs dist [other/dist ...]
// Compare built sites without a GPU. Model the same encoding as startup-transfer.
// The preview, starter and mesh are fixed. Actual first-frame traffic also
// includes a variable number of streamed textures and warmups.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

async function measure(root) {
  const read = (file, encoding) => readFile(join(root, file), encoding)
  const manifest = new Set(JSON.parse(await read('site.json', 'utf8')))
  const html = await read('index.html', 'utf8')
  const bytes = async file => {
    assert.ok(manifest.has(file), 'Missing from site.json ' + file)
    const buffer = await read(file)
    return /\.(?:js|html|svg|json)$/.test(file) ? gzipSync(buffer).length : buffer.length
  }

  // esbuild's minified side-effect imports and "from" clauses. Ignore
  // import() for editors, exports and other on-demand code.
  const modules = new Set(Array.from(html.matchAll(/(?:src|href)="([\w.-]+\.js)"/g), m => m[1]))
  assert.ok(modules.size >= 2)
  let scripts = 0
  for (const file of modules) {
    const source = await read(file, 'utf8')
    for (const [, path] of source.matchAll(/\b(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g)) modules.add(path)
    scripts += await bytes(file)
  }
  const terrain = await bytes(html.match(/name="terrain-worker" content="([^"]+)"/)[1])
  const packed = html.match(/data-packed="([^"]+)"/)?.[1]
  const raw = html.match(/(?:data-raw|href)="([^"]+\.bin)"/)[1]
  const geometry = await bytes(packed ?? raw)
  if (packed) assert.ok(geometry < await bytes(raw), 'The packed mesh should save bytes')
  const starters = [...manifest].filter(file => /^assets\/start-[\w-]+\.webp$/.test(file))
  assert.equal(starters.length, 1)
  const starter = await bytes(starters[0])
  const page = await bytes('index.html') + await bytes('preview.webp')
  const offline = await read('offline.html', 'utf8')
  const inline = Math.max(...Array.from(offline.matchAll(/<script>([\s\S]*?)<\/script>/gi), m => Buffer.byteLength(m[1])))
  assert.ok(inline > 0)
  const music = 'examples/waterfallmusic/index.html'
  return {
    build: JSON.parse(await read('version.json', 'utf8')),
    files: modules.size + 5, scripts, terrain, geometry, starter, page,
    opening: scripts + terrain + geometry + starter + page,
    offline: Buffer.byteLength(offline), largestInlineScript: inline,
    musicPage: manifest.has(music) ? await bytes(music) : undefined,
  }
}

const roots = process.argv.slice(2)
for (const root of roots.length ? roots : ['dist']) console.log(JSON.stringify(await measure(root)))
