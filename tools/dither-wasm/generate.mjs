// Build-time only. WAT2WASM=/path/to/wabt-1.0.39/bin/wat2wasm node tools/dither-wasm/generate.mjs [--check]
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('kernel.wat', import.meta.url))
const target = new URL('../../packages/waterfall-core/music/dither.ts', import.meta.url)
const dir = mkdtempSync(join(tmpdir(), 'waterfall-dither-'))
let bytes
try {
  const file = join(dir, 'kernel.wasm')
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [source, '-o', file])
  bytes = readFileSync(file)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
new WebAssembly.Module(bytes)
const text = readFileSync(target, 'utf8')
const pattern = /^(const encoded =\s*)'[A-Za-z0-9+/=]*'$/m
if (!pattern.test(text)) throw Error('Missing inline dither kernel')
const updated = text.replace(pattern, "$1'" + bytes.toString('base64') + "'")
if (text !== updated) {
  if (process.argv.includes('--check')) throw Error('Run tools/dither-wasm/generate.mjs to refresh dither.ts')
  writeFileSync(target, updated)
}
console.log('Stereo PCM kernel verified, ' + bytes.length + ' bytes')
