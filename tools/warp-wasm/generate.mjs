// WABT 1.0.39, only for development. From the repository root run
// WAT2WASM=/path/to/wat2wasm node tools/warp-wasm/generate.mjs [--check]
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('kernel.wat', import.meta.url))
const target = new URL('../../packages/waterfall-core/music/waterfallmusic/devices/warp-simd.ts', import.meta.url)
const dir = mkdtempSync(join(tmpdir(), 'waterfall-warp-'))
try {
  const out = join(dir, 'kernel.wasm')
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [source, '-o', out], { stdio: 'inherit' })
  const bytes = readFileSync(out)
  new WebAssembly.Module(bytes)
  const text = readFileSync(target, 'utf8')
  const pattern = /^(const encoded =\s*)'[a-f0-9]*'$/m
  if (!pattern.test(text)) throw Error('Missing inline Warp kernel')
  const updated = text.replace(pattern, "$1'" + bytes.toString('hex') + "'")
  if (updated !== text) {
    if (process.argv.includes('--check')) throw Error('Run tools/warp-wasm/generate.mjs to refresh warp-simd.ts')
    writeFileSync(target, updated)
  }
  console.log('Stereo Warp kernel verified, ' + bytes.length + ' bytes')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
