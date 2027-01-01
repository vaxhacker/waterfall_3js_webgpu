// Release inventory. Check the *shipped* bytes without compiling TypeScript,
// running a player or downloading a compiler. --check-source also verifies
// the WAT through each original generator, always in read-only check mode.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const args = process.argv.slice(2)
const source = args.length === 1 && args[0] === '--check-source'
assert.ok(!args.length || source, 'Usage: node tools/release/wasm.mjs [--check-source]')

const kernels = [
  { dir: 'buffer-wasm', host: 'examples/mixer/waterfallmusic/buffering.ts', literal: 'bufferBytes', encoding: 'base64',
    functions: { edit: 2, plan: 4, reserve: 4, gate: 4, preview: 4, pack: 3, handover: 5 }, ownedPages: 0 },
  { dir: 'audio-wasm', host: 'src/audio/fourier.ts', literal: 'fourierBytes', encoding: 'base64',
    functions: { fft: 5, mac: 3, advance: 3 }, ownedPages: 0 },
  { dir: 'dither-wasm', host: 'examples/mixer/dither.ts', literal: 'encoded', encoding: 'base64',
    functions: { channel: 14 }, ownedPages: 11 },
  ...[4, 8].map(factor => ({
    dir: 'cassette-wasm', host: 'src/audio/cassette-block.ts', literal: 'packet' + factor + 'Bytes',
    encoding: 'base64', functions: { run: 5 }, ownedPages: 1,
  })),
  { dir: 'eq-wasm', host: 'src/audio/dynamic-eq.ts', literal: 'eqBytes', encoding: 'base64',
    functions: { run: 9 }, ownedPages: 2 },
  { dir: 'mic-wasm', host: 'src/audio/field/block.ts', literal: 'encoded', encoding: 'base64',
    functions: { run: 1 }, ownedPages: 1 },
  { dir: 'peak-wasm', host: 'examples/mixer/waterfallmusic/four-engine.ts', literal: 'peakBytes',
    encoding: 'base64', functions: { run: 1 }, ownedPages: 1 },
  { dir: 'tape-wasm', host: 'examples/mixer/waterfallmusic/devices/tape.ts', literal: 'encoded',
    encoding: 'base64', functions: { decode: 2 }, ownedPages: 10 },
  { dir: 'tube-wasm', host: 'examples/mixer/waterfallmusic/guitar/tubes.ts', literal: 'tubeBytes',
    encoding: 'base64', functions: { cascade: 2, triode: 2 }, ownedPages: 1 },
  { dir: 'warp-wasm', host: 'examples/mixer/waterfallmusic/devices/warp-simd.ts', literal: 'encoded',
    encoding: 'hex', functions: { score: 5 }, ownedPages: 1 },
]

// A new generator needs a deliberate entry, including which side owns memory.
const found = readdirSync(root + 'tools', { withFileTypes: true })
  .filter(entry => entry.isDirectory() && entry.name.endsWith('-wasm'))
  .map(entry => entry.name).sort()
assert.deepEqual(found, [...new Set(kernels.map(k => k.dir))].sort(), 'Update the audio kernel inventory')

for (const { dir, host, literal, encoding, functions, ownedPages } of kernels) {
  const importsMemory = ownedPages === 0
  const text = readFileSync(root + host, 'utf8')
  const matches = [...text.matchAll(new RegExp("^const " + literal + " =\\s*'([^']+)'$", 'gm'))]
  assert.equal(matches.length, 1, host + ' needs one embedded module')
  const bytes = Buffer.from(matches[0][1], encoding)
  assert.equal(bytes.toString(encoding), matches[0][1], host + ' invalid ' + encoding)
  const module = new WebAssembly.Module(bytes)
  assert.deepEqual(WebAssembly.Module.imports(module),
    importsMemory ? [{ module: 'env', name: 'memory', kind: 'memory' }] : [], dir + ' imports')

  // No audio goes through this instance. One page suffices to inspect the
  // interface. The room, FFT and Opal hosts size their own pages at runtime.
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 })
  const { exports } = new WebAssembly.Instance(module, importsMemory ? { env: { memory } } : {})
  const names = Object.keys(functions)
  if (!importsMemory) {
    names.push('memory')
    assert.ok(exports.memory instanceof WebAssembly.Memory, dir + ' memory')
    assert.equal(exports.memory.buffer.byteLength, ownedPages * 65536, dir + ' scratch size')
    assert.throws(() => exports.memory.grow(1), RangeError, dir + ' must keep views stable')
  }
  assert.deepEqual(Object.keys(exports).sort(), names.sort(), dir + ' exports')
  for (const [name, count] of Object.entries(functions)) {
    assert.equal(typeof exports[name], 'function', dir + '/' + name)
    assert.equal(exports[name].length, count, dir + '/' + name + ' argument count')
  }
  console.log(dir, literal, bytes.length, 'bytes', names.join(', '))
}

// A single generator can own multiple quality levels.
if (source) for (const dir of found) {
  execFileSync(process.execPath, ['tools/' + dir + '/generate.mjs', '--check'],
    { cwd: root, stdio: 'inherit' })
}
