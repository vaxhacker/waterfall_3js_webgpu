// WABT 1.0.39, only for development. From the repository root run
// WAT2WASM=/path/to/wat2wasm node tools/tape-wasm/generate.mjs [--check]
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
if (args.length && (args.length !== 1 || args[0] !== '--check'))
  throw Error('Usage: node tools/tape-wasm/generate.mjs [--check]')
const source = fileURLToPath(new URL('kernel.wat', import.meta.url))
const target = new URL('../../packages/waterfall-core/music/waterfallmusic/devices/tape.ts', import.meta.url)
const text = readFileSync(target, 'utf8')
const pattern = /^(const encoded =\s*)'[A-Za-z0-9+/=]*'$/gm
if (text.match(pattern)?.length !== 1) throw Error('Expected one embedded tape decoder')
const dir = mkdtempSync(join(tmpdir(), 'waterfall-tape-'))
try {
  const out = join(dir, 'kernel.wasm')
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [source, '-o', out], { stdio: 'inherit' })
  const bytes = readFileSync(out)
  if (!WebAssembly.validate(bytes)) throw Error('Invalid tape decoder')
  const updated = text.replace(pattern, "$1'" + bytes.toString('base64') + "'")
  if (updated !== text) {
    if (args.length) throw Error('Run tools/tape-wasm/generate.mjs to refresh tape.ts')
    writeFileSync(target, updated)
  }
  console.log('Tape decoder verified, ' + bytes.length + ' bytes')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
