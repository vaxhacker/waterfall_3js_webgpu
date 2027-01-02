// Run with WABT 1.0.39 from the repository root. --check never edits the host.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const input = fileURLToPath(new URL('kernel.wat', import.meta.url))
const host = new URL('../../src/audio/vintage-block.ts', import.meta.url)
const source = readFileSync(host, 'utf8')
const pattern = /^const vintageBytes = '[A-Za-z0-9+/=]*'$/gm
if (source.match(pattern)?.length !== 1) throw Error('Expected one vintageBytes declaration')
// The JS WABT CLI can truncate stdout on binary data. Read the file it
// wrote so --check compares the entire module, including SIMD constants.
const work = mkdtempSync(join(tmpdir(), 'vintage-'))
let bytes
try {
  const output = join(work, 'kernel.wasm')
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [input, '-o', output])
  bytes = readFileSync(output)
} finally {
  rmSync(work, { recursive: true })
}
if (!WebAssembly.validate(bytes)) throw Error('Invalid EQ+ module or missing SIMD support')
const updated = source.replace(pattern, "const vintageBytes = '" + bytes.toString('base64') + "'")
if (source !== updated) {
  if (process.argv.includes('--check')) throw Error('Refresh the EQ+ module with tools/vintage-wasm/generate.mjs')
  writeFileSync(host, updated)
}
console.log('EQ+ stereo cascade verified, ' + bytes.length + ' bytes')
