// WABT 1.0.39, development only. Run from the repository root.
// WAT2WASM=/path/to/wat2wasm node tools/peak-wasm/generate.mjs [--check]
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Unroll both FIRs at build time. Each f64x2 holds left then right. Splat
// the same coefficient into both lanes, newest frame first, so every
// multiply and add stays in the same order as peakInterpolator.channel.
function fir(taps, table, output) {
  const phases = ['$a', '$b', '$c']
  const body = phases.map(p => `(local.set ${p} (v128.const f64x2 0 0))`)
  for (let j = 0; j < taps; j++) {
    body.push(`(local.set $x (v128.load offset=${(64 - j) * 16} (local.get $p)))`)
    for (const [k, phase] of phases.entries()) {
      const at = table + 8 * (j * 3 + k)
      const product = `(f64x2.mul (v128.load64_splat offset=${at} (i32.const 0)) (local.get $x))`
      body.push(`(local.set ${phase} (f64x2.add (local.get ${phase}) ${product}))`)
    }
  }
  // Include the raw samples as well as the three reconstructed phases.
  body.push('(local.set $peak (f64x2.abs (v128.load offset=1024 (local.get $p))))')
  for (const phase of phases) {
    body.push(`(local.set $peak (f64x2.pmax (local.get $peak) (f64x2.abs (local.get ${phase}))))`)
  }
  body.push(`(f64.store offset=${output} (i32.shl (local.get $i) (i32.const 3))
      (f64.max (f64x2.extract_lane 0 (local.get $peak)) (f64x2.extract_lane 1 (local.get $peak))))`)
  return body.join('\n      ')
}

const wat = `(module
  ;; One fixed page per limiter, fresh for each cassette. All offsets in bytes.
  ;; First 1024 bytes retain 64 driven stereo pairs. Host writes n <= 128
  ;; more at 1024. Normalized quarter-phase tables start at 4096 and 5120.
  ;; Each bank returns n linked double peaks, beginning at 8192 and 9216.
  (memory (export "memory") 1 1)
  (func (export "run") (param $n i32)
    (local $i i32) (local $p i32) (local $x v128)
    (local $a v128) (local $b v128) (local $c v128) (local $peak v128)
    (if (i32.eqz (local.get $n)) (then return))
    (loop $samples
      (local.set $p (i32.shl (local.get $i) (i32.const 4)))
      ${fir(24, 4096, 8192)}
      ${fir(64, 5120, 9216)}
      (local.set $i (i32.add (local.get $i) (i32.const 1)))
      (br_if $samples (i32.lt_u (local.get $i) (local.get $n))))
    ;; Keep the final 64 pairs even across short or overlapping tails.
    (memory.copy (i32.const 0) (i32.shl (local.get $n) (i32.const 4)) (i32.const 1024))))`

const args = process.argv.slice(2)
if (args.length && (args.length !== 1 || args[0] !== '--check'))
  throw Error('Usage: node tools/peak-wasm/generate.mjs [--check]')
const target = new URL('../../packages/waterfall-core/music/waterfallmusic/four-engine.ts', import.meta.url)
const dir = mkdtempSync(join(tmpdir(), 'waterfall-peak-'))
try {
  const source = join(dir, 'peak.wat')
  const out = join(dir, 'peak.wasm')
  writeFileSync(source, wat)
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [source, '-o', out], { stdio: 'inherit' })
  const bytes = readFileSync(out)
  if (!WebAssembly.validate(bytes)) throw Error('Invalid peak kernel or unavailable SIMD support')
  const text = readFileSync(target, 'utf8')
  const declaration = /^(const peakBytes =\s*)'[A-Za-z0-9+/=]*'$/gm
  if (text.match(declaration)?.length !== 1) throw Error('Expected one inline peak kernel')
  const updated = text.replace(declaration, `$1'${bytes.toString('base64')}'`)
  if (updated !== text) {
    if (args.length) throw Error('Run tools/peak-wasm/generate.mjs to refresh four-engine.ts')
    writeFileSync(target, updated)
  }
  console.log(`Four stereo peak kernel verified, ${bytes.length} bytes`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
