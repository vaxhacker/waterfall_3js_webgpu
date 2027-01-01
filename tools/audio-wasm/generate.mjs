// The hosted build and single-file player both use the checked-in bytes.
// Only this generator needs WABT. Run from the project root with Node 20+
//   npm exec --package=wabt@1.0.39 -- node tools/audio-wasm/generate.mjs --check
// Drop --check to refresh the bytes, or set WAT2WASM to a local executable.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
if (args.length && (args.length !== 1 || args[0] !== '--check'))
  throw Error('Usage: node tools/audio-wasm/generate.mjs [--check]')

const wat = fileURLToPath(new URL('kernels.wat', import.meta.url))
const target = new URL('../../packages/waterfall-core/src/audio/fourier.ts', import.meta.url)
const source = readFileSync(target, 'utf8')
const declaration = /^const fourierBytes = '[A-Za-z0-9+/=]*'$/gm
if (source.match(declaration)?.length !== 1) throw Error('Expected one fourierBytes string in packages/waterfall-core/src/audio/fourier.ts')

const dir = mkdtempSync(join(tmpdir(), 'waterfall-fft-'))
try {
  const path = join(dir, 'kernels.wasm')
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [wat, '-o', path], { stdio: 'inherit' })
  const bytes = readFileSync(path)
  if (!WebAssembly.validate(bytes)) throw Error('Invalid Wasm or unavailable SIMD support')
  const updated = source.replace(declaration, `const fourierBytes = '${bytes.toString('base64')}'`)
  if (source !== updated) {
    if (args.length) throw Error('Wasm bytes out of date. Run tools/audio-wasm/generate.mjs without --check.')
    writeFileSync(target, updated)
  }
  console.log(`packages/waterfall-core/src/audio/fourier.ts matches kernels.wat (${bytes.length} bytes)`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
