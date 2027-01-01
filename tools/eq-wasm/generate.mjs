// Only developers need WABT 1.0.39. Run at the repository root with
// WAT2WASM=/path/to/wat2wasm node tools/eq-wasm/generate.mjs [--check]
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const input = fileURLToPath(new URL('kernel.wat', import.meta.url))
const host = new URL('../../packages/waterfall-core/src/audio/dynamic-eq.ts', import.meta.url)
const source = readFileSync(host, 'utf8')
const pattern = /^const eqBytes = '[A-Za-z0-9+/=]*'$/gm
if (source.match(pattern)?.length !== 1) throw Error('Expected one eqBytes declaration')
const bytes = execFileSync(process.env.WAT2WASM || 'wat2wasm', [input, '-o', '-'])
if (!WebAssembly.validate(bytes)) throw Error('Invalid EQ module or missing SIMD support')
const updated = source.replace(pattern, "const eqBytes = '" + bytes.toString('base64') + "'")
if (source !== updated) {
  if (process.argv.includes('--check')) throw Error('Refresh the EQ module with tools/eq-wasm/generate.mjs')
  writeFileSync(host, updated)
}
console.log('Dynamic EQ verified, ' + bytes.length + ' bytes')
